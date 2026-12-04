'use strict';
const fs = require('node:fs');
const path = require('node:path');
const {execFileSync} = require('node:child_process');

function inspectFile(filename, text) {
    const failures = [];
    const normalized = filename.replaceAll('\\', '/');
    if (/(^|\/)\.secrets\//i.test(normalized) || /(^|\/)\.env(?:\.[^/]+)?$/i.test(normalized) && !/\.example$/i.test(normalized) || /(^|\/)application-local\.properties$/i.test(normalized)) {
        failures.push('archivo privado versionado');
    }
    if (/\.sql$/i.test(filename) && /INSERT\s+INTO\s+[`"]?(?:usuario|usuarios|users)[`"]?\b/i.test(text)) {
        failures.push('dump SQL con datos de usuarios');
    }
    if (/-----BEGIN (?:RSA |EC |OPENSSH |DSA )?PRIVATE KEY-----/.test(text)) failures.push('llave privada');
    if (/\bgh[pousr]_[A-Za-z0-9]{30,}\b|\bgithub_pat_[A-Za-z0-9_]{30,}\b/.test(text)) failures.push('token GitHub');
    if (/https:\/\/api\.render\.com\/deploy\/srv-[a-z0-9]+\?key=[a-zA-Z0-9_-]{16,}/.test(text)) failures.push('Deploy Hook privado');
    return failures;
}

function inspectRepository(root) {
    const files = execFileSync('git', ['ls-files', '-z'], {cwd:root, encoding:'utf8'}).split('\0').filter(Boolean);
    const findings = [];
    for (const filename of files) {
        const target = path.join(root, filename);
        if (!fs.existsSync(target)) continue;
        if (!/\.(?:sql|properties|ya?ml|json|xml|md|txt|cjs|js|java|ps1|py|env|pem|key)$|(^|\/)\.env(?:\.[^/]+)?$/i.test(filename) && !filename.includes('.secrets/')) continue;
        if (fs.statSync(target).size > 2 * 1024 * 1024) continue;
        const text = fs.readFileSync(target, 'utf8');
        for (const reason of inspectFile(filename, text)) findings.push({file:filename, reason});
    }
    return findings;
}
if (require.main === module) {
    const root = execFileSync('git',['rev-parse','--show-toplevel'],{encoding:'utf8'}).trim();
    const findings = inspectRepository(root);
    for (const finding of findings) console.error(`${finding.file}: ${finding.reason}`);
    if (findings.length) process.exitCode=1;
    else console.log('PASS: revisión de archivos versionados actuales sin datos SQL de usuarios, archivos privados ni firmas de credenciales conocidas. El historial se revisa por separado.');
}
module.exports = {inspectFile, inspectRepository};
