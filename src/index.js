const json = (data, status = 200, extraHeaders = {}) => {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      ...extraHeaders
    }
  });
};

const COOKIE_NAME = "lt_session";
const SESSION_DAYS = 7;
const PASSWORD_ITERATIONS = 120000;

function randomToken() {
  const bytes = crypto.getRandomValues(new Uint8Array(32));
  return Array.from(bytes, b => b.toString(16).padStart(2, "0")).join("");
}

async function sha256(value) {
  const data = new TextEncoder().encode(value);
  const hash = await crypto.subtle.digest("SHA-256", data);
  return Array.from(new Uint8Array(hash), b =>
    b.toString(16).padStart(2, "0")
  ).join("");
}

async function hashPassword(password) {
  const salt = randomToken();

  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(password),
    "PBKDF2",
    false,
    ["deriveBits"]
  );

  const bits = await crypto.subtle.deriveBits(
    {
      name: "PBKDF2",
      salt: new TextEncoder().encode(salt),
      iterations: PASSWORD_ITERATIONS,
      hash: "SHA-256"
    },
    key,
    256
  );

  const hash = Array.from(new Uint8Array(bits), b =>
    b.toString(16).padStart(2, "0")
  ).join("");

  return `${salt}:${PASSWORD_ITERATIONS}:${hash}`;
}

async function verifyPassword(password, stored) {
  try {
    const [salt, iterations, expected] = stored.split(":");

    const key = await crypto.subtle.importKey(
      "raw",
      new TextEncoder().encode(password),
      "PBKDF2",
      false,
      ["deriveBits"]
    );

    const bits = await crypto.subtle.deriveBits(
      {
        name: "PBKDF2",
        salt: new TextEncoder().encode(salt),
        iterations: Number(iterations),
        hash: "SHA-256"
      },
      key,
      256
    );

    const actual = Array.from(new Uint8Array(bits), b =>
      b.toString(16).padStart(2, "0")
    ).join("");

    return actual === expected;
  } catch {
    return false;
  }
}

function getCookie(request, name) {
  const cookie = request.headers.get("Cookie") || "";
  const match = cookie.split(";").map(x => x.trim())
    .find(x => x.startsWith(name + "="));

  return match ? match.substring(name.length + 1) : null;
}

function sessionCookie(token) {
  return `${COOKIE_NAME}=${token}; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=${SESSION_DAYS * 86400}`;
}

function clearSessionCookie() {
  return `${COOKIE_NAME}=; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=0`;
}

async function createSession(env, employee) {
  const token = randomToken();
  const sessionId = await sha256(token);

  const now = new Date();
  const expires = new Date(now.getTime() + SESSION_DAYS * 86400000);

  await env.DB.prepare(`
    INSERT INTO sessions (id, employee_id, company_id, expires_at, created_at)
    VALUES (?, ?, ?, ?, ?)
  `).bind(
    sessionId,
    employee.id,
    employee.company_id,
    expires.toISOString(),
    now.toISOString()
  ).run();

  return token;
}

async function getSession(request, env) {
  const token = getCookie(request, COOKIE_NAME);
  if (!token) return null;

  const sessionId = await sha256(token);

  const result = await env.DB.prepare(`
    SELECT
      employees.id,
      employees.full_name,
      employees.username,
      employees.role,
      employees.company_id,
      sessions.id AS session_id,
      sessions.expires_at
    FROM sessions
    JOIN employees ON employees.id = sessions.employee_id
    WHERE sessions.id = ?
    LIMIT 1
  `).bind(sessionId).first();

  if (!result) return null;

  if (new Date(result.expires_at).getTime() < Date.now()) {
    await env.DB.prepare(
      "DELETE FROM sessions WHERE id = ?"
    ).bind(sessionId).run();

    return null;
  }

  return result;
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const path = url.pathname;

    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204 });
    }

    try {
      if (path === "/api/test" && request.method === "GET") {
        const result = await env.DB.prepare(
          "SELECT name FROM sqlite_master WHERE type='table'"
        ).all();

        return json({
          success: true,
          database: "connected",
          tables: result.results
        });
      }

      if (path === "/api/setup-status" && request.method === "GET") {
        const result = await env.DB.prepare(
          "SELECT COUNT(*) AS total FROM employees"
        ).first();

        return json({
          success: true,
          setupRequired: Number(result.total) === 0
        });
      }

      if (path === "/api/setup" && request.method === "POST") {
        const body = await request.json();

        const { setupKey, companyName, username, password, fullName } = body;

        if (!env.SESSION_SECRET) {
          return json({
            success: false,
            error: "SESSION_SECRET ayarlanmamış."
          }, 500);
        }

        if (setupKey !== env.SESSION_SECRET) {
          return json({
            success: false,
            error: "Kurulum anahtarı hatalı."
          }, 401);
        }

        if (!companyName || !username || !password || !fullName) {
          return json({
            success: false,
            error: "Tüm alanları doldurun."
          }, 400);
        }

        if (String(password).length < 8) {
          return json({
            success: false,
            error: "Şifre en az 8 karakter olmalı."
          }, 400);
        }

        const existing = await env.DB.prepare(
          "SELECT COUNT(*) AS total FROM employees"
        ).first();

        if (Number(existing.total) > 0) {
          return json({
            success: false,
            error: "İlk kurulum zaten yapılmış."
          }, 403);
        }

        const companyId = crypto.randomUUID();
        const employeeId = crypto.randomUUID();
        const now = new Date().toISOString();
        const passwordHash = await hashPassword(String(password));

        await env.DB.prepare(`
          INSERT INTO companies (id, name, created_at)
          VALUES (?, ?, ?)
        `).bind(companyId, companyName.trim(), now).run();

        await env.DB.prepare(`
          INSERT INTO company_settings (company_id, name)
          VALUES (?, ?)
        `).bind(companyId, companyName.trim()).run();

        await env.DB.prepare(`
          INSERT INTO employees
          (id, company_id, full_name, username, password_hash, role, created_at)
          VALUES (?, ?, ?, ?, ?, 'owner', ?)
        `).bind(
          employeeId,
          companyId,
          fullName.trim(),
          username.trim().toLowerCase(),
          passwordHash,
          now
        ).run();

        const employee = {
          id: employeeId,
          company_id: companyId
        };

        const token = await createSession(env, employee);

        return json({
          success: true,
          message: "Yönetici hesabı oluşturuldu."
        }, 200, {
          "Set-Cookie": sessionCookie(token)
        });
      }

      if (path === "/api/login" && request.method === "POST") {
        const body = await request.json();
        const username = String(body.username || "").trim().toLowerCase();
        const password = String(body.password || "");

        if (!username || !password) {
          return json({
            success: false,
            error: "Kullanıcı adı ve şifre gerekli."
          }, 400);
        }

        const employee = await env.DB.prepare(`
          SELECT id, company_id, full_name, username, password_hash, role
          FROM employees
          WHERE username = ?
          LIMIT 1
        `).bind(username).first();

        if (!employee || !(await verifyPassword(password, employee.password_hash))) {
          return json({
            success: false,
            error: "Kullanıcı adı veya şifre hatalı."
          }, 401);
        }

        const token = await createSession(env, employee);

        return json({
          success: true,
          employee: {
            id: employee.id,
            fullName: employee.full_name,
            username: employee.username,
            role: employee.role,
            companyId: employee.company_id
          }
        }, 200, {
          "Set-Cookie": sessionCookie(token)
        });
      }

      if (path === "/api/me" && request.method === "GET") {
        const session = await getSession(request, env);

        if (!session) {
          return json({
            success: false,
            error: "Oturum bulunamadı."
          }, 401);
        }

        return json({
          success: true,
          employee: {
            id: session.id,
            fullName: session.full_name,
            username: session.username,
            role: session.role,
            companyId: session.company_id
          }
        });
      }

      if (path === "/api/logout" && request.method === "POST") {
        const token = getCookie(request, COOKIE_NAME);

        if (token) {
          const sessionId = await sha256(token);

          await env.DB.prepare(
            "DELETE FROM sessions WHERE id = ?"
          ).bind(sessionId).run();
        }

        return json({ success: true }, 200, {
          "Set-Cookie": clearSessionCookie()
        });
      }

      if (path.startsWith("/api/")) {
        return json({
          success: false,
          error: "API adresi bulunamadı."
        }, 404);
      }

      return env.ASSETS.fetch(request);

    } catch (error) {
      console.error("LiderTeklif API Hatası:", error);

      return json({
        success: false,
        error: error.message || "Bilinmeyen sunucu hatası."
      }, 500);
    }
  }
};
