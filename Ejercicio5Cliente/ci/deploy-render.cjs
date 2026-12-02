'use strict';

const fs = require('node:fs');
const path = require('node:path');

const requiredJobs = ['gestor-frontend', 'gestor-backend', 'gestor-database'];

function validateApproval(approval, expectedCommit) {
    if (!/^[a-f0-9]{40}$/.test(expectedCommit || '') || approval.commit !== expectedCommit) {
        throw new Error('El commit aprobado no coincide con el commit de la liberacion.');
    }
    if (!Array.isArray(approval.checks) || approval.checks.length !== requiredJobs.length) {
        throw new Error('Se requieren los tres resultados de verificacion.');
    }
    for (const job of requiredJobs) {
        const matches = approval.checks.filter(check => check.job === job);
        if (matches.length !== 1 || matches[0].result !== 'SUCCESS' || matches[0].commit !== expectedCommit || !/^[1-9]\d*$/.test(String(matches[0].build))) {
            throw new Error(`No existe aprobacion valida del mismo commit para ${job}.`);
        }
    }
}

function deploymentUrl(hook, commit, serviceId) {
    let url;
    try { url = new URL(hook); } catch { throw new Error('Deploy Hook ausente o invalido.'); }
    if (url.protocol !== 'https:' || url.hostname !== 'api.render.com' || url.port || url.username || url.password || url.hash ||
        url.pathname !== `/deploy/${serviceId}` || !url.searchParams.get('key') ||
        [...url.searchParams.keys()].some(key => key !== 'key')) {
        throw new Error('Deploy Hook no corresponde al servicio de Render autorizado.');
    }
    url.searchParams.set('ref', commit);
    return url;
}

async function deploy(approval, env, request = fetch, onAccepted = () => {}) {
    validateApproval(approval, env.RELEASE_SHA);
    // Validar ambos secretos antes de enviar cualquier solicitud.
    const targets = [
        {service: 'backend', url: deploymentUrl(env.RENDER_BACK_HOOK, approval.commit, 'srv-dc28i82fngtc73an7cd0')},
        {service: 'frontend', url: deploymentUrl(env.RENDER_FRONT_HOOK, approval.commit, 'srv-dc28ik1ksfps73ddbpog')}
    ];
    const deployments = [];
    for (const target of targets) {
        let response;
        try {
            response = await request(target.url, {method: 'POST', redirect: 'error', signal: AbortSignal.timeout(30000)});
        } catch {
            throw new Error(`No se pudo solicitar el despliegue de ${target.service}; no se reintenta automaticamente.`);
        }
        if (response.status !== 200) {
            throw new Error(`Render no confirmo un despliegue identificado de ${target.service} (HTTP ${response.status}).`);
        }
        let body;
        try { body = await response.json(); } catch { throw new Error('Render devolvio una respuesta de despliegue invalida.'); }
        if (!/^dep-[a-z0-9]+$/.test(body.deploy?.id || '')) {
            throw new Error('Render no devolvio el identificador del despliegue.');
        }
        deployments.push({service: target.service, commit: approval.commit, deployId: body.deploy.id, status: 'REQUESTED'});
        await onAccepted([...deployments]);
    }
    return deployments;
}

if (require.main === module) {
    (async () => {
        const approvalPath = process.argv[2];
        const approval = JSON.parse(fs.readFileSync(approvalPath, 'utf8'));
        const deployments = await deploy(approval, process.env, fetch, accepted => {
            fs.writeFileSync(path.join(path.dirname(approvalPath), 'render-deployments.json'), JSON.stringify(accepted, null, 2) + '\n');
        });
        for (const item of deployments) console.log(`${item.service}: ${item.deployId}, commit ${item.commit}, solicitud aceptada por Render`);
    })().catch(error => {
        // No imprimir URLs, respuestas completas ni valores de credenciales.
        console.error(error.message);
        process.exitCode = 1;
    });
}

module.exports = {deploy, validateApproval, deploymentUrl};
