const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

const source = fs.readFileSync(require.resolve('./server'), 'utf8');

function handlers({ student = null, configured = true, error = null } = {}) {
  const context = {
    app: { get: (_path, handler) => { context.me = handler; } },
    isDatabaseConfigured: () => configured,
    findStudentSession: async token => {
      context.token = token;
      if (error) throw error;
      return student;
    },
    readCookies: request => request.cookies,
    STUDENT_COOKIE: 'math4speed_student'
  };
  vm.runInNewContext(source.slice(source.indexOf('async function requireStudent('), source.indexOf('function validPassword(')), context);
  vm.runInNewContext(source.slice(source.indexOf("app.get('/api/student/me',"), source.indexOf("app.post('/api/student/practice-sessions',")), context);
  return context;
}

async function invoke(handler, cookies = {}) {
  const request = { cookies };
  const response = {
    statusCode: 200,
    status(code) { this.statusCode = code; return this; },
    json(body) { this.body = body; return this; }
  };
  await handler(request, response, error => { response.nextCalled = true; response.error = error; });
  return { request, response };
}

test('student session check treats missing and expired sessions as a normal signed-out state', async () => {
  for (const cookies of [{}, { math4speed_student: 'expired-token' }]) {
    const routes = handlers();
    const { response } = await invoke(routes.me, cookies);
    assert.equal(response.statusCode, 200);
    assert.equal(response.body.student, null);
    assert.equal(routes.token, cookies.math4speed_student);
  }
});

test('session check returns the authenticated student and protected routes still require login', async () => {
  const student = { id: 'student-id', displayName: 'Mia', className: '7a' };
  const routes = handlers({ student });
  const cookies = { math4speed_student: 'valid-token' };
  assert.equal((await invoke(routes.me, cookies)).response.body.student, student);
  assert.equal(routes.token, 'valid-token');
  const authenticated = await invoke(routes.requireStudent, cookies);
  assert.equal(authenticated.request.student, student);
  assert.equal(authenticated.response.nextCalled, true);
  for (const missingCookies of [{}, { math4speed_student: 'expired-token' }]) {
    const { response } = await invoke(handlers().requireStudent, missingCookies);
    assert.equal(response.statusCode, 401);
    assert.equal(response.nextCalled, undefined);
  }
});

test('session check preserves configuration and database errors', async () => {
  assert.equal((await invoke(handlers({ configured: false }).me)).response.statusCode, 503);
  const error = new Error('database unavailable');
  assert.equal((await invoke(handlers({ error }).me)).response.error, error);
});
