'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const {deploy} = require('../ci/deploy-render.cjs');
const sha = 'a'.repeat(40);
const approval = () => ({commit: sha, checks: ['gestor-frontend', 'gestor-backend', 'gestor-database'].map(job => ({job, build: 1, commit: sha, result: 'SUCCESS'}))});
const env = {RELEASE_SHA: sha, RENDER_BACK_HOOK: 'https://api.render.com/deploy/srv-dc28i82fngtc73an7cd0?key=test-only', RENDER_FRONT_HOOK: 'https://api.render.com/deploy/srv-dc28ik1ksfps73ddbpog?key=test-only'};

test('no llama a Render si falla, falta o cambia el commit de una verificacion', async () => {
    const cases = [approval(), approval(), approval(), approval(), approval()];
    cases[0].checks[0].result = 'FAILURE';
    cases[1].checks.pop();
    cases[2].checks[1].commit = 'b'.repeat(40);
    cases[3].checks[1].job = 'gestor-frontend';
    cases[4].commit = 'b'.repeat(40);
    for (const candidate of cases) {
        let calls = 0;
        await assert.rejects(deploy(candidate, env, async () => { calls++; }));
        assert.equal(calls, 0);
    }
});

test('valida ambos hooks antes de enviar y rechaza destinos distintos', async () => {
    for (const invalid of ['https://example.com/?key=test-only', env.RENDER_BACK_HOOK, 'https://api.render.com/deploy/srv-dc28ik1ksfps73ddbpog?key=test-only&ref=other']) {
        let calls = 0;
        await assert.rejects(deploy(approval(), {...env, RENDER_FRONT_HOOK: invalid}, async () => { calls++; }));
        assert.equal(calls, 0);
    }
});

test('solo solicita despliegues del SHA aprobado y no exporta secretos', async () => {
    const calls = [];
    const result = await deploy(approval(), env, async (url, options) => {
        calls.push({url, options});
        return {status: 200, json: async () => ({deploy: {id: `dep-test${calls.length}`}})};
    });
    assert.equal(calls.length, 2);
    for (const call of calls) {
        assert.equal(call.url.searchParams.get('ref'), sha);
        assert.equal(call.options.method, 'POST');
        assert.equal(call.options.redirect, 'error');
    }
    assert.equal(JSON.stringify(result).includes('test-only'), false);
    assert.equal(result[0].commit, sha);
});

test('un error HTTP o de red detiene la entrega y no reintenta', async () => {
    for (const status of [202, 401, 500]) {
        let calls = 0;
        await assert.rejects(deploy(approval(), env, async () => { calls++; return {status}; }));
        assert.equal(calls, 1);
    }
    await assert.rejects(deploy(approval(), env, async () => { throw new Error(env.RENDER_BACK_HOOK); }), error => !error.message.includes('test-only'));
});

test('conserva el ID del primer despliegue si Render rechaza el segundo', async () => {
    let calls = 0;
    let accepted = [];
    await assert.rejects(deploy(approval(), env, async () => {
        calls++;
        return calls === 1 ? {status: 200, json: async () => ({deploy: {id: 'dep-first'}})} : {status: 500};
    }, partial => { accepted = partial; }));
    assert.equal(accepted.length, 1);
    assert.equal(accepted[0].deployId, 'dep-first');
    assert.equal(accepted[0].commit, sha);
});
