'use strict';
const {test} = require('node:test');
const assert = require('node:assert/strict');
const {inspectFile} = require('../ci/repository-security.cjs');
test('bloquea datos SQL de usuarios aunque el archivo esté en la raiz', () => {
    assert.deepEqual(inspectFile('dump.sql', 'INSERT INTO `usuario` VALUES (1);'), ['dump SQL con datos de usuarios']);
    assert.deepEqual(inspectFile('schema.sql', 'CREATE TABLE usuario (id int);'), []);
});
test('bloquea archivos privados y permite ejemplos sin secretos', () => {
    for (const file of ['.env','.env.local','api/.secrets/private.txt','application-local.properties']) {
        assert.ok(inspectFile(file,'').includes('archivo privado versionado'));
    }
    assert.deepEqual(inspectFile('.env.example','DB_PASSWORD=<configurar>'), []);
});
test('detecta firmas de credenciales sin imprimir su contenido', () => {
    assert.ok(inspectFile('key.pem', ['-----BEGIN','PRIVATE KEY-----'].join(' ')).includes('llave privada'));
    assert.ok(inspectFile('config.txt','gh'+'p_'+'x'.repeat(40)).includes('token GitHub'));
    assert.ok(inspectFile('config.txt','https://api.render.com/deploy/srv-example?key='+'x'.repeat(20)).includes('Deploy Hook privado'));
    assert.deepEqual(inspectFile('doc.txt','https://render.com/docs/deploy-hooks'), []);
});
