import http from 'http';
import url from 'url';

/**
 * Guía de Configuración de Servidor DHCP con isc-dhcp-server en Ubuntu Server 20.04.4 LTS
 * Servidor HTTP nativo en Node.js que expone una interfaz gráfica web e API REST.
 */

export const dhcpGuideData = {
  title: "Configuración de Servidor DHCP en Ubuntu Server 20.04.4",
  subtitle: "Procedimiento paso a paso con isc-dhcp-server y Netplan",
  os: "Ubuntu Server 20.04.4 LTS",
  package: "isc-dhcp-server",
  steps: [
    {
      id: 1,
      number: "01",
      title: "Instalar el servidor DHCP",
      description: "Actualiza los repositorios de paquetes del sistema e instala el paquete `isc-dhcp-server`.",
      commands: [
        { label: "Actualizar repositorios", code: "sudo apt update" },
        { label: "Instalar isc-dhcp-server", code: "sudo apt install isc-dhcp-server -y" }
      ],
      notes: "El modificador `-y` confirma automáticamente la instalación de las dependencias requeridas."
    },
    {
      id: 2,
      number: "02",
      title: "Identificar tu interfaz de red",
      description: "Determina el nombre exacto de la interfaz de red física o virtual a la que el servidor DHCP entregará las direcciones IP.",
      commands: [
        { label: "Listar interfaces de red e IPs", code: "ip a" },
        { label: "Verificar tabla de enrutamiento", code: "ip route" }
      ],
      examples: ["enp0s3", "ens33", "eth0"],
      notes: "Para el resto de este procedimiento, asumiremos que la interfaz identificada es `enp0s3`."
    },
    {
      id: 3,
      number: "03",
      title: "Indicar qué interfaz utilizará DHCP",
      description: "Edita el archivo de configuración por defecto de isc-dhcp-server para especificar la interfaz IPv4.",
      file: "/etc/default/isc-dhcp-server",
      commands: [
        { label: "Editar configuración de interfaz", code: "sudo nano /etc/default/isc-dhcp-server" }
      ],
      configSnippet: {
        target: 'INTERFACESv4=""',
        replacement: 'INTERFACESv4="enp0s3"'
      },
      shortcuts: "Guardar en nano: Ctrl + O → Enter → Salir: Ctrl + X",
      notes: "Si tienes múltiples interfaces donde entregarás DHCP, puedes separarlas por espacios (ej. `INTERFACESv4=\"enp0s3 enp0s8\"`)."
    },
    {
      id: 4,
      number: "04",
      title: "Configurar la red DHCP",
      description: "Define el bloque de red, rango de asignación, puerta de enlace (gateway), servidores DNS y tiempos de concesión (lease time) en el archivo principal de configuración.",
      file: "/etc/dhcp/dhcpd.conf",
      commands: [
        { label: "Editar dhcpd.conf", code: "sudo nano /etc/dhcp/dhcpd.conf" }
      ],
      codeBlock: {
        language: "dhcpd",
        code: `subnet 192.168.1.0 netmask 255.255.255.0 {
    range 192.168.1.100 192.168.1.200;
    option routers 192.168.1.1;
    option subnet-mask 255.255.255.0;
    option domain-name-servers 8.8.8.8, 1.1.1.1;
    default-lease-time 600;
    max-lease-time 7200;
}`
      },
      summaryTable: [
        { param: "Red", value: "192.168.1.0/24" },
        { param: "Rango DHCP", value: "192.168.1.100 - 192.168.1.200" },
        { param: "Gateway (Router)", value: "192.168.1.1" },
        { param: "Máscara de Red", value: "255.255.255.0" },
        { param: "DNS Principales", value: "8.8.8.8, 1.1.1.1" },
        { param: "Default Lease Time", value: "600 segundos (10 min)" },
        { param: "Max Lease Time", value: "7200 segundos (2 hrs)" }
      ],
      warning: "Importante: Estos valores deben coincidir con la subred que realmente estés utilizando en tu entorno de red local."
    },
    {
      id: 5,
      number: "05",
      title: "Configurar IP estática en el servidor",
      description: "El servidor DHCP debe poseer una IP fija dentro de la subred para funcionar correctamente. En Ubuntu Server 20.04 la red se gestiona mediante Netplan.",
      commands: [
        { label: "Listar archivos de Netplan", code: "ls /etc/netplan/" },
        { label: "Editar la configuración de Netplan", code: "sudo nano /etc/netplan/00-installer-config.yaml" }
      ],
      codeBlock: {
        language: "yaml",
        code: `network:
  version: 2
  ethernets:
    enp0s3:
      dhcp4: no
      addresses:
        - 192.168.1.1/24`
      },
      applyCommands: [
        { label: "Aplicar cambios de red con Netplan", code: "sudo netplan apply" },
        { label: "Verificar la nueva IP asignada", code: "ip a" }
      ],
      notes: "Respeta estrictamente la sangría de espacios en el archivo YAML de Netplan, ya que no permite tabulaciones."
    },
    {
      id: 6,
      number: "06",
      title: "Verificar la configuración DHCP",
      description: "Ejecuta el verificador de sintaxis de isc-dhcp-server antes de reiniciar el servicio para validar que no haya errores tipográficos o de formato.",
      commands: [
        { label: "Probar sintaxis de dhcpd.conf", code: "sudo dhcpd -t -cf /etc/dhcp/dhcpd.conf" }
      ],
      expectedOutput: "Si todo está correcto, el comando finalizará sin mostrar mensajes de error.",
      notes: "Un código de salida 0 indica una configuración sintácticamente válida."
    },
    {
      id: 7,
      number: "07",
      title: "Iniciar el servicio DHCP",
      description: "Reinicia el servicio `isc-dhcp-server` para aplicar los cambios de configuración y verifica su estado operacional.",
      commands: [
        { label: "Reiniciar servicio isc-dhcp-server", code: "sudo systemctl restart isc-dhcp-server" },
        { label: "Comprobar estado del servicio", code: "sudo systemctl status isc-dhcp-server" }
      ],
      expectedStatus: "Active: active (running)",
      statusBadge: "active (running)"
    },
    {
      id: 8,
      number: "08",
      title: "Hacer que DHCP inicie automáticamente",
      description: "Habilita el inicio automático del servicio durante la secuencia de arranque del servidor.",
      commands: [
        { label: "Habilitar servicio en el arranque", code: "sudo systemctl enable isc-dhcp-server" }
      ],
      notes: "Esto garantiza que si el servidor Ubuntu se reinicia, el servicio DHCP volverá a subir sin intervención manual."
    },
    {
      id: 9,
      number: "09",
      title: "Configurar Firewall (UFW)",
      description: "Si el cortafuegos UFW está activo, se debe permitir el tráfico UDP en el puerto 67 (DHCP Server).",
      commands: [
        { label: "Permitir puerto 67 UDP en el firewall", code: "sudo ufw allow 67/udp" },
        { label: "Verificar estado del firewall", code: "sudo ufw status" }
      ],
      notes: "El cliente DHCP envía sus peticiones al puerto UDP 67 del servidor y recibe respuesta en el puerto UDP 68."
    },
    {
      id: 10,
      number: "10",
      title: "Verificar IPs asignadas y logs del servicio",
      description: "Inspecciona la tabla de concesiones activas (leases) y monitorea las solicitudes de IP de los clientes en tiempo real.",
      commands: [
        { label: "Consultar archivo de leases asignadas", code: "cat /var/lib/dhcp/dhcpd.leases" },
        { label: "Ver logs del servicio DHCP con journalctl", code: "sudo journalctl -u isc-dhcp-server" },
        { label: "Monitorear registros en tiempo real en syslog", code: "sudo tail -f /var/log/syslog" }
      ],
      logFlow: [
        { step: "1. DHCPDISCOVER", desc: "El cliente busca un servidor DHCP en la red." },
        { step: "2. DHCPOFFER", desc: "El servidor ofrece una IP libre (ej. 192.168.1.100)." },
        { step: "3. DHCPREQUEST", desc: "El cliente solicita formalmente usar la IP ofrecida." },
        { step: "4. DHCPACK", desc: "El servidor confirma y otorga la concesión de la IP." }
      ]
    }
  ]
};

// Generador sintáctico de configuración dhcpd.conf
export function generateDhcpdConf(params = {}) {
  const subnet = params.subnet || '192.168.1.0';
  const netmask = params.netmask || '255.255.255.0';
  const rangeStart = params.rangeStart || '192.168.1.100';
  const rangeEnd = params.rangeEnd || '192.168.1.200';
  const router = params.router || '192.168.1.1';
  const dns = params.dns || '8.8.8.8, 1.1.1.1';
  const defaultLease = params.defaultLease || '600';
  const maxLease = params.maxLease || '7200';

  return `subnet ${subnet} netmask ${netmask} {
    range ${rangeStart} ${rangeEnd};
    option routers ${router};
    option subnet-mask ${netmask};
    option domain-name-servers ${dns};
    default-lease-time ${defaultLease};
    max-lease-time ${maxLease};
}`;
}

// Generador sintáctico de configuración Netplan YAML
export function generateNetplanYaml(params = {}) {
  const iface = params.iface || 'enp0s3';
  const ip = params.ip || '192.168.1.1/24';

  return `network:
  version: 2
  ethernets:
    ${iface}:
      dhcp4: no
      addresses:
        - ${ip}`;
}

// Renderizador del HTML completo
function renderHTML() {
  const stepsHTML = dhcpGuideData.steps.map(step => {
    let commandsHTML = '';
    if (step.commands && step.commands.length > 0) {
      commandsHTML = step.commands.map(cmd => `
        <div class="cmd-group">
          <div class="cmd-label">${cmd.label}</div>
          <div class="code-box">
            <code>${cmd.code}</code>
            <button class="copy-btn" onclick="copyText('${cmd.code.replace(/'/g, "\\'")}', this)">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path></svg>
              <span>Copiar</span>
            </button>
          </div>
        </div>
      `).join('');
    }

    let codeBlockHTML = '';
    if (step.codeBlock) {
      codeBlockHTML = `
        <div class="code-block-wrapper">
          <div class="code-block-header">
            <span class="lang-tag">${step.codeBlock.language}</span>
            <span class="file-path">${step.file || ''}</span>
            <button class="copy-btn" onclick="copyText(\`${step.codeBlock.code.replace(/`/g, '\\`')}\`, this)">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path></svg>
              <span>Copiar código</span>
            </button>
          </div>
          <pre><code>${escapeHTML(step.codeBlock.code)}</code></pre>
        </div>
      `;
    }

    let summaryTableHTML = '';
    if (step.summaryTable) {
      summaryTableHTML = `
        <div class="table-responsive">
          <table class="data-table">
            <thead>
              <tr>
                <th>Parámetro</th>
                <th>Valor / Configuración</th>
              </tr>
            </thead>
            <tbody>
              ${step.summaryTable.map(row => `
                <tr>
                  <td class="font-medium">${row.param}</td>
                  <td><code>${row.value}</code></td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      `;
    }

    let configSnippetHTML = '';
    if (step.configSnippet) {
      configSnippetHTML = `
        <div class="snippet-card">
          <div class="snippet-row">
            <span class="snippet-tag find">Buscar:</span>
            <code>${step.configSnippet.target}</code>
          </div>
          <div class="snippet-row">
            <span class="snippet-tag replace">Reemplazar por:</span>
            <code>${step.configSnippet.replacement}</code>
          </div>
        </div>
      `;
    }

    let shortcutsHTML = step.shortcuts ? `
      <div class="shortcut-box">
        <span class="key-icon">⌨️</span> <strong>Atajos de teclado:</strong> ${step.shortcuts}
      </div>
    ` : '';

    let warningHTML = step.warning ? `
      <div class="alert-box warning">
        <span class="alert-icon">⚠️</span>
        <div>${step.warning}</div>
      </div>
    ` : '';

    let applyCommandsHTML = '';
    if (step.applyCommands) {
      applyCommandsHTML = step.applyCommands.map(cmd => `
        <div class="cmd-group">
          <div class="cmd-label">${cmd.label}</div>
          <div class="code-box">
            <code>${cmd.code}</code>
            <button class="copy-btn" onclick="copyText('${cmd.code.replace(/'/g, "\\'")}', this)">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path></svg>
              <span>Copiar</span>
            </button>
          </div>
        </div>
      `).join('');
    }

    let statusBadgeHTML = step.statusBadge ? `
      <div class="status-preview">
        <span class="status-label">Estado esperado:</span>
        <span class="badge active-badge"><span class="pulse-dot"></span> ${step.statusBadge}</span>
      </div>
    ` : '';

    let logFlowHTML = '';
    if (step.logFlow) {
      logFlowHTML = `
        <div class="log-flow-container">
          <div class="log-flow-title">Flujo de Intercambio de Paquetes DORA (DHCP):</div>
          <div class="log-grid">
            ${step.logFlow.map(item => `
              <div class="log-step-card">
                <div class="log-step-header">${item.step}</div>
                <div class="log-step-desc">${item.desc}</div>
              </div>
            `).join('')}
          </div>
        </div>
      `;
    }

    return `
      <article class="step-card" id="paso-${step.id}">
        <div class="step-header">
          <div class="step-number-badge">${step.number}</div>
          <div class="step-title-area">
            <h3>Paso ${step.id}: ${step.title}</h3>
            ${step.file ? `<span class="file-badge">📄 ${step.file}</span>` : ''}
          </div>
          <label class="step-check-label" title="Marcar como completado">
            <input type="checkbox" class="step-checkbox" onchange="toggleStepCompleted(${step.id})" id="check-step-${step.id}">
            <span class="custom-checkbox"></span>
          </label>
        </div>

        <p class="step-description">${step.description}</p>

        ${commandsHTML}
        ${configSnippetHTML}
        ${shortcutsHTML}
        ${codeBlockHTML}
        ${summaryTableHTML}
        ${applyCommandsHTML}
        ${warningHTML}
        ${statusBadgeHTML}
        ${logFlowHTML}

        ${step.notes ? `<div class="step-notes">💡 <strong>Nota:</strong> ${step.notes}</div>` : ''}
      </article>
    `;
  }).join('');

  return `<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Guía de Configuración: isc-dhcp-server en Ubuntu Server 20.04.4</title>
  <meta name="description" content="Guía paso a paso para instalar, configurar y verificar un servidor DHCP en Ubuntu Server 20.04.4 LTS con isc-dhcp-server y Netplan.">
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700;800&family=JetBrains+Mono:wght@400;500;600&display=swap" rel="stylesheet">
  <style>
    :root {
      --bg-dark: #090d16;
      --bg-card: #111827;
      --bg-card-hover: #162032;
      --bg-code: #060911;
      --accent-green: #10b981;
      --accent-green-glow: rgba(16, 185, 129, 0.2);
      --accent-cyan: #06b6d4;
      --accent-blue: #3b82f6;
      --text-main: #f3f4f6;
      --text-muted: #9ca3af;
      --text-dim: #6b7280;
      --border-color: #1f2937;
      --border-bright: #374151;
      --warning-bg: rgba(245, 158, 11, 0.1);
      --warning-border: #f59e0b;
      --warning-text: #fbbf24;
      --radius-sm: 6px;
      --radius-md: 10px;
      --radius-lg: 16px;
      --shadow-lg: 0 20px 25px -5px rgba(0, 0, 0, 0.5), 0 10px 10px -5px rgba(0, 0, 0, 0.3);
    }

    * { margin: 0; padding: 0; box-sizing: border-box; }
    html { scroll-behavior: smooth; }

    body {
      background-color: var(--bg-dark);
      color: var(--text-main);
      font-family: 'Inter', system-ui, -apple-system, sans-serif;
      line-height: 1.6;
      font-size: 15px;
      min-height: 100vh;
      display: flex;
      flex-direction: column;
    }

    /* Custom Scrollbar */
    ::-webkit-scrollbar { width: 8px; }
    ::-webkit-scrollbar-track { background: var(--bg-dark); }
    ::-webkit-scrollbar-thumb { background: var(--border-bright); border-radius: 4px; }
    ::-webkit-scrollbar-thumb:hover { background: var(--accent-cyan); }

    /* Header */
    header {
      background: linear-gradient(180deg, rgba(17,24,39,0.95) 0%, rgba(9,13,22,0.98) 100%);
      backdrop-filter: blur(12px);
      border-bottom: 1px solid var(--border-color);
      position: sticky;
      top: 0;
      z-index: 100;
      padding: 16px 24px;
    }

    .header-container {
      max-width: 1200px;
      margin: 0 auto;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 16px;
    }

    .brand {
      display: flex;
      align-items: center;
      gap: 12px;
    }

    .brand-icon {
      width: 40px;
      height: 40px;
      background: linear-gradient(135deg, #10b981 0%, #06b6d4 100%);
      border-radius: 10px;
      display: flex;
      align-items: center;
      justify-content: center;
      font-weight: 800;
      font-size: 18px;
      color: #090d16;
      box-shadow: 0 0 15px var(--accent-green-glow);
    }

    .brand-text h1 {
      font-size: 18px;
      font-weight: 700;
      letter-spacing: -0.02em;
      color: var(--text-main);
    }

    .brand-text p {
      font-size: 12px;
      color: var(--accent-cyan);
      font-family: 'JetBrains Mono', monospace;
    }

    .header-badges {
      display: flex;
      align-items: center;
      gap: 10px;
    }

    .os-badge {
      background: rgba(233, 84, 32, 0.15);
      color: #ff7043;
      border: 1px solid rgba(233, 84, 32, 0.3);
      padding: 4px 10px;
      border-radius: 20px;
      font-size: 12px;
      font-weight: 600;
    }

    .pkg-badge {
      background: rgba(6, 182, 212, 0.15);
      color: var(--accent-cyan);
      border: 1px solid rgba(6, 182, 212, 0.3);
      padding: 4px 10px;
      border-radius: 20px;
      font-size: 12px;
      font-weight: 600;
    }

    /* Main Layout */
    .app-container {
      max-width: 1200px;
      margin: 0 auto;
      padding: 32px 24px 64px;
      display: grid;
      grid-template-columns: 280px 1fr;
      gap: 32px;
      width: 100%;
      flex: 1;
    }

    /* Sidebar Navigation */
    aside.sidebar {
      position: sticky;
      top: 90px;
      height: fit-content;
      max-height: calc(100vh - 110px);
      overflow-y: auto;
      display: flex;
      flex-direction: column;
      gap: 20px;
    }

    .progress-card {
      background: var(--bg-card);
      border: 1px solid var(--border-color);
      border-radius: var(--radius-md);
      padding: 18px;
    }

    .progress-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      font-size: 13px;
      font-weight: 600;
      margin-bottom: 8px;
    }

    .progress-bar-bg {
      width: 100%;
      height: 8px;
      background: var(--bg-code);
      border-radius: 4px;
      overflow: hidden;
    }

    .progress-bar-fill {
      height: 100%;
      width: 0%;
      background: linear-gradient(90deg, #10b981, #06b6d4);
      transition: width 0.3s ease;
    }

    .nav-card {
      background: var(--bg-card);
      border: 1px solid var(--border-color);
      border-radius: var(--radius-md);
      padding: 16px;
    }

    .nav-title {
      font-size: 11px;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.08em;
      color: var(--text-dim);
      margin-bottom: 12px;
    }

    .toc-list {
      list-style: none;
      display: flex;
      flex-direction: column;
      gap: 4px;
    }

    .toc-link {
      display: flex;
      align-items: center;
      gap: 10px;
      padding: 8px 10px;
      border-radius: var(--radius-sm);
      color: var(--text-muted);
      text-decoration: none;
      font-size: 13px;
      transition: all 0.15s ease;
    }

    .toc-link:hover {
      background: var(--bg-card-hover);
      color: var(--text-main);
    }

    .toc-num {
      font-family: 'JetBrains Mono', monospace;
      font-size: 11px;
      color: var(--accent-cyan);
      font-weight: 600;
    }

    /* Content Area */
    main.content {
      display: flex;
      flex-direction: column;
      gap: 28px;
    }

    .hero-banner {
      background: linear-gradient(135deg, rgba(17, 24, 39, 0.8) 0%, rgba(6, 182, 212, 0.08) 100%);
      border: 1px solid var(--border-bright);
      border-radius: var(--radius-lg);
      padding: 32px;
      box-shadow: var(--shadow-lg);
      position: relative;
      overflow: hidden;
    }

    .hero-banner::before {
      content: '';
      position: absolute;
      top: 0; left: 0; width: 4px; height: 100%;
      background: linear-gradient(180deg, var(--accent-green), var(--accent-cyan));
    }

    .hero-banner h2 {
      font-size: 26px;
      font-weight: 800;
      margin-bottom: 8px;
      letter-spacing: -0.02em;
    }

    .hero-banner p {
      color: var(--text-muted);
      font-size: 15px;
      max-width: 720px;
    }

    /* Generator Tool Box */
    .generator-box {
      background: var(--bg-card);
      border: 1px solid var(--border-bright);
      border-radius: var(--radius-md);
      padding: 24px;
      margin-top: 16px;
    }

    .generator-title {
      font-size: 16px;
      font-weight: 700;
      margin-bottom: 12px;
      display: flex;
      align-items: center;
      gap: 8px;
      color: var(--accent-green);
    }

    .form-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(180px, 1fr));
      gap: 12px;
      margin-bottom: 16px;
    }

    .form-group label {
      display: block;
      font-size: 11px;
      font-weight: 600;
      text-transform: uppercase;
      color: var(--text-dim);
      margin-bottom: 4px;
    }

    .form-group input {
      width: 100%;
      background: var(--bg-code);
      border: 1px solid var(--border-color);
      border-radius: var(--radius-sm);
      padding: 8px 12px;
      color: var(--text-main);
      font-family: 'JetBrains Mono', monospace;
      font-size: 13px;
      outline: none;
      transition: border-color 0.15s;
    }

    .form-group input:focus {
      border-color: var(--accent-cyan);
    }

    /* Step Cards */
    .step-card {
      background: var(--bg-card);
      border: 1px solid var(--border-color);
      border-radius: var(--radius-lg);
      padding: 28px;
      box-shadow: var(--shadow-lg);
      transition: border-color 0.2s ease;
      scroll-margin-top: 100px;
    }

    .step-card:hover {
      border-color: var(--border-bright);
    }

    .step-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 16px;
      margin-bottom: 16px;
    }

    .step-number-badge {
      background: linear-gradient(135deg, rgba(16, 185, 129, 0.2), rgba(6, 182, 212, 0.2));
      color: var(--accent-green);
      font-family: 'JetBrains Mono', monospace;
      font-size: 14px;
      font-weight: 700;
      width: 36px;
      height: 36px;
      border-radius: 50%;
      display: flex;
      align-items: center;
      justify-content: center;
      border: 1px solid rgba(16, 185, 129, 0.4);
      flex-shrink: 0;
    }

    .step-title-area {
      flex: 1;
    }

    .step-title-area h3 {
      font-size: 18px;
      font-weight: 700;
      color: var(--text-main);
    }

    .file-badge {
      font-size: 12px;
      font-family: 'JetBrains Mono', monospace;
      color: var(--accent-cyan);
      background: rgba(6, 182, 212, 0.1);
      padding: 2px 8px;
      border-radius: 4px;
      margin-top: 4px;
      display: inline-block;
    }

    .step-check-label {
      cursor: pointer;
      display: flex;
      align-items: center;
    }

    .step-checkbox { display: none; }

    .custom-checkbox {
      width: 24px;
      height: 24px;
      border: 2px solid var(--border-bright);
      border-radius: 6px;
      display: flex;
      align-items: center;
      justify-content: center;
      transition: all 0.2s ease;
    }

    .step-checkbox:checked + .custom-checkbox {
      background: var(--accent-green);
      border-color: var(--accent-green);
    }

    .step-checkbox:checked + .custom-checkbox::after {
      content: '✓';
      color: #090d16;
      font-weight: 800;
      font-size: 14px;
    }

    .step-description {
      color: var(--text-muted);
      margin-bottom: 20px;
      font-size: 14.5px;
    }

    /* Commands & Code Boxes */
    .cmd-group {
      margin-bottom: 14px;
    }

    .cmd-label {
      font-size: 12px;
      font-weight: 600;
      color: var(--text-dim);
      margin-bottom: 4px;
    }

    .code-box {
      background: var(--bg-code);
      border: 1px solid var(--border-color);
      border-radius: var(--radius-sm);
      padding: 10px 14px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      font-family: 'JetBrains Mono', monospace;
      font-size: 13.5px;
      color: #a7f3d0;
    }

    .copy-btn {
      background: rgba(255, 255, 255, 0.05);
      border: 1px solid var(--border-bright);
      color: var(--text-muted);
      padding: 5px 10px;
      border-radius: var(--radius-sm);
      cursor: pointer;
      font-size: 11px;
      display: flex;
      align-items: center;
      gap: 5px;
      transition: all 0.15s ease;
      font-family: 'Inter', sans-serif;
    }

    .copy-btn:hover {
      background: var(--accent-cyan);
      color: #090d16;
      border-color: var(--accent-cyan);
      font-weight: 600;
    }

    .code-block-wrapper {
      background: var(--bg-code);
      border: 1px solid var(--border-color);
      border-radius: var(--radius-md);
      overflow: hidden;
      margin: 16px 0;
    }

    .code-block-header {
      background: rgba(255, 255, 255, 0.03);
      border-bottom: 1px solid var(--border-color);
      padding: 8px 14px;
      display: flex;
      align-items: center;
      justify-content: space-between;
    }

    .lang-tag {
      font-size: 10px;
      font-weight: 700;
      text-transform: uppercase;
      background: var(--border-bright);
      color: var(--text-main);
      padding: 2px 6px;
      border-radius: 3px;
    }

    .file-path {
      font-family: 'JetBrains Mono', monospace;
      font-size: 11px;
      color: var(--text-dim);
    }

    pre {
      padding: 16px;
      overflow-x: auto;
      font-family: 'JetBrains Mono', monospace;
      font-size: 13px;
      line-height: 1.5;
      color: #e2e8f0;
    }

    /* Tables */
    .table-responsive {
      overflow-x: auto;
      margin: 16px 0;
      border-radius: var(--radius-sm);
      border: 1px solid var(--border-color);
    }

    .data-table {
      width: 100%;
      border-collapse: collapse;
      text-align: left;
      font-size: 13.5px;
    }

    .data-table th {
      background: rgba(255, 255, 255, 0.03);
      padding: 10px 14px;
      color: var(--text-dim);
      font-size: 11px;
      text-transform: uppercase;
      border-bottom: 1px solid var(--border-color);
    }

    .data-table td {
      padding: 10px 14px;
      border-bottom: 1px solid var(--border-color);
      color: var(--text-muted);
    }

    .data-table tr:last-child td { border-bottom: none; }

    /* Snippet Box */
    .snippet-card {
      background: var(--bg-code);
      border: 1px dashed var(--border-bright);
      border-radius: var(--radius-md);
      padding: 14px;
      margin: 16px 0;
      display: flex;
      flex-direction: column;
      gap: 8px;
    }

    .snippet-row {
      display: flex;
      align-items: center;
      gap: 12px;
      font-family: 'JetBrains Mono', monospace;
      font-size: 13px;
    }

    .snippet-tag {
      font-size: 11px;
      font-weight: 700;
      text-transform: uppercase;
      padding: 2px 6px;
      border-radius: 3px;
      width: 110px;
      text-align: right;
    }

    .snippet-tag.find { background: rgba(239, 68, 68, 0.2); color: #fca5a5; }
    .snippet-tag.replace { background: rgba(16, 185, 129, 0.2); color: #6ee7b7; }

    .shortcut-box {
      background: rgba(59, 130, 246, 0.1);
      border: 1px solid rgba(59, 130, 246, 0.3);
      color: #93c5fd;
      padding: 10px 14px;
      border-radius: var(--radius-sm);
      font-size: 13px;
      margin: 12px 0;
    }

    .alert-box {
      padding: 12px 16px;
      border-radius: var(--radius-sm);
      font-size: 13.5px;
      margin: 16px 0;
      display: flex;
      align-items: flex-start;
      gap: 10px;
    }

    .alert-box.warning {
      background: var(--warning-bg);
      border: 1px solid var(--warning-border);
      color: var(--warning-text);
    }

    .status-preview {
      display: flex;
      align-items: center;
      gap: 10px;
      margin-top: 14px;
    }

    .badge.active-badge {
      background: rgba(16, 185, 129, 0.15);
      color: var(--accent-green);
      border: 1px solid var(--accent-green);
      padding: 4px 10px;
      border-radius: 20px;
      font-size: 12px;
      font-weight: 700;
      display: inline-flex;
      align-items: center;
      gap: 6px;
    }

    .pulse-dot {
      width: 8px;
      height: 8px;
      background: var(--accent-green);
      border-radius: 50%;
      box-shadow: 0 0 8px var(--accent-green);
      animation: pulse 1.5s infinite;
    }

    @keyframes pulse {
      0% { opacity: 0.4; }
      50% { opacity: 1; }
      100% { opacity: 0.4; }
    }

    .log-flow-container {
      margin-top: 16px;
      background: var(--bg-code);
      padding: 16px;
      border-radius: var(--radius-md);
      border: 1px solid var(--border-color);
    }

    .log-flow-title {
      font-size: 12px;
      font-weight: 700;
      text-transform: uppercase;
      color: var(--text-dim);
      margin-bottom: 12px;
    }

    .log-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
      gap: 10px;
    }

    .log-step-card {
      background: rgba(255, 255, 255, 0.02);
      border: 1px solid var(--border-color);
      padding: 10px;
      border-radius: var(--radius-sm);
    }

    .log-step-header {
      font-family: 'JetBrains Mono', monospace;
      font-size: 12px;
      font-weight: 700;
      color: var(--accent-cyan);
      margin-bottom: 4px;
    }

    .log-step-desc {
      font-size: 12px;
      color: var(--text-dim);
    }

    .step-notes {
      margin-top: 16px;
      font-size: 13px;
      color: var(--text-muted);
      border-top: 1px solid var(--border-color);
      padding-top: 12px;
    }

    /* Footer */
    footer {
      border-top: 1px solid var(--border-color);
      padding: 24px;
      text-align: center;
      color: var(--text-dim);
      font-size: 13px;
      margin-top: auto;
    }

    /* Responsive */
    @media (max-width: 900px) {
      .app-container {
        grid-template-columns: 1fr;
      }
      aside.sidebar {
        position: relative;
        top: 0;
        max-height: none;
      }
    }
  </style>
</head>
<body>

  <header>
    <div class="header-container">
      <div class="brand">
        <div class="brand-icon">DHCP</div>
        <div class="brand-text">
          <h1>Guía de Servidor DHCP</h1>
          <p>isc-dhcp-server</p>
        </div>
      </div>
      <div class="header-badges">
        <span class="os-badge">Ubuntu 20.04.4 LTS</span>
        <span class="pkg-badge">Netplan YAML</span>
      </div>
    </div>
  </header>

  <div class="app-container">
    
    <aside class="sidebar">
      <div class="progress-card">
        <div class="progress-header">
          <span>Progreso de Guía</span>
          <span id="progress-text">0 / 10</span>
        </div>
        <div class="progress-bar-bg">
          <div class="progress-bar-fill" id="progress-fill"></div>
        </div>
      </div>

      <div class="nav-card">
        <div class="nav-title">Índice de Pasos</div>
        <ul class="toc-list">
          ${dhcpGuideData.steps.map(s => `
            <li>
              <a href="#paso-${s.id}" class="toc-link">
                <span class="toc-num">${s.number}</span>
                <span class="toc-text">${s.title}</span>
              </a>
            </li>
          `).join('')}
          <li>
            <a href="#actividad-practica" class="toc-link">
              <span class="toc-num">🎯</span>
              <span class="toc-text">Actividad Práctica</span>
            </a>
          </li>
        </ul>
      </div>
    </aside>

    <main class="content">
      
      <section class="hero-banner">
        <h2>${dhcpGuideData.title}</h2>
        <p>${dhcpGuideData.subtitle}. Esta guía te permitirá configurar Ubuntu Server como el servidor encargando de entregar IPs dinámicas a los equipos de tu red local.</p>
        
        <div class="generator-box">
          <div class="generator-title">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 2v4M12 18v4M4.93 4.93l2.83 2.83M16.24 16.24l2.83 2.83M2 12h4M18 12h4M4.93 19.07l2.83-2.83M16.24 7.76l2.83-2.83"/></svg>
            Generador Personalizado de Configuración
          </div>
          <div class="form-grid">
            <div class="form-group">
              <label>Interfaz de Red</label>
              <input type="text" id="gen-iface" value="enp0s3" oninput="updateLiveConfig()">
            </div>
            <div class="form-group">
              <label>Subred (Subnet)</label>
              <input type="text" id="gen-subnet" value="192.168.1.0" oninput="updateLiveConfig()">
            </div>
            <div class="form-group">
              <label>Máscara de Red</label>
              <input type="text" id="gen-netmask" value="255.255.255.0" oninput="updateLiveConfig()">
            </div>
            <div class="form-group">
              <label>Rango Inicio</label>
              <input type="text" id="gen-rstart" value="192.168.1.100" oninput="updateLiveConfig()">
            </div>
            <div class="form-group">
              <label>Rango Fin</label>
              <input type="text" id="gen-rend" value="192.168.1.200" oninput="updateLiveConfig()">
            </div>
            <div class="form-group">
              <label>Gateway / Router</label>
              <input type="text" id="gen-router" value="192.168.1.1" oninput="updateLiveConfig()">
            </div>
          </div>
          <div class="code-block-wrapper">
            <div class="code-block-header">
              <span class="lang-tag">LIVE CONFIG /etc/dhcp/dhcpd.conf</span>
              <button class="copy-btn" onclick="copyText(document.getElementById('live-dhcpd-output').innerText, this)">Copiar Configuración</button>
            </div>
            <pre><code id="live-dhcpd-output">subnet 192.168.1.0 netmask 255.255.255.0 {
    range 192.168.1.100 192.168.1.200;
    option routers 192.168.1.1;
    option subnet-mask 255.255.255.0;
    option domain-name-servers 8.8.8.8, 1.1.1.1;
    default-lease-time 600;
    max-lease-time 7200;
}</code></pre>
          </div>
        </div>
      </section>

      <section class="steps-list">
        ${stepsHTML}
        <!-- ACTIVIDAD PRÁCTICA PARA ESTUDIANTES -->
        <article class="step-card activity-card" id="actividad-practica" style="border: 2px solid var(--accent-cyan); background: linear-gradient(135deg, rgba(17, 24, 39, 0.95) 0%, rgba(6, 182, 212, 0.05) 100%);">
          <div class="step-header">
            <div class="step-number-badge" style="background: rgba(6, 182, 212, 0.2); color: var(--accent-cyan); border-color: var(--accent-cyan);">🎯</div>
            <div class="step-title-area">
              <h3 style="color: var(--accent-cyan);">Actividad Práctica: Despliegue de Servidor DHCP en Entorno Real</h3>
              <span class="file-badge" style="background: rgba(16, 185, 129, 0.15); color: var(--accent-green);">📝 Evaluación / Taller de Aprendizaje</span>
            </div>
          </div>

          <p class="step-description">
            Con base en la información y procedimientos explicados en esta guía, realiza el siguiente taller práctico individual o en parejas. Deberás configurar un servidor DHCP en <strong>Ubuntu Server 20.04.4</strong> aplicando los parámetros del escenario indicado a continuación.
          </p>

          <!-- ESCENARIO DEL CASO -->
          <div style="background: rgba(255, 255, 255, 0.03); border: 1px solid var(--border-bright); border-radius: var(--radius-md); padding: 20px; margin-bottom: 24px;">
            <h4 style="color: var(--accent-green); margin-bottom: 12px; font-size: 15px; display: flex; align-items: center; gap: 8px;">
              <span>📋</span> Escenario de Red Asignado
            </h4>
            <p style="font-size: 14px; color: var(--text-muted); margin-bottom: 16px;">
              La empresa <em>TechCorp Solutions</em> necesita implementar un servidor DHCP dinámico en su departamento de desarrollo utilizando Ubuntu Server. Se te han asignado los siguientes requerimientos técnicos:
            </p>

            <div class="table-responsive">
              <table class="data-table">
                <thead>
                  <tr>
                    <th>Parámetro de Red</th>
                    <th>Valor Solicitado</th>
                  </tr>
                </thead>
                <tbody>
                  <tr><td>Interfaz del servidor</td><td><code>enp0s8</code> (o la segunda interfaz de red del equipo)</td></tr>
                  <tr><td>IP Estática del Servidor</td><td><code>10.20.0.10/24</code></td></tr>
                  <tr><td>Segmento de Red (Subred)</td><td><code>10.20.0.0/24</code></td></tr>
                  <tr><td>Rango DHCP para Clientes</td><td><code>10.20.0.100</code> hasta <code>10.20.0.200</code></td></tr>
                  <tr><td>Puerta de Enlace (Gateway)</td><td><code>10.20.0.1</code></td></tr>
                  <tr><td>Servidores DNS</td><td><code>1.1.1.1</code>, <code>8.8.8.8</code></td></tr>
                  <tr><td>Lease Time por Defecto</td><td><code>1800</code> segundos (30 minutos)</td></tr>
                  <tr><td>Lease Time Máximo</td><td><code>28800</code> segundos (8 horas)</td></tr>
                </tbody>
              </table>
            </div>
          </div>

          <!-- ENTREGABLES / PASOS DE LA ACTIVIDAD -->
          <h4 style="color: var(--text-main); margin-bottom: 12px; font-size: 15px;">🛠️ Tareas a Realizar por el Estudiante:</h4>

          <ol style="padding-left: 20px; color: var(--text-muted); line-height: 1.8; margin-bottom: 24px; font-size: 14px;">
            <li><strong>Configuración de Red Estática:</strong> Modifica el archivo Netplan (<code>/etc/netplan/00-installer-config.yaml</code>) para asignar la IP fija <code>10.20.0.10/24</code> en la interfaz <code>enp0s8</code> y aplica los cambios con <code>sudo netplan apply</code>.</li>
            <li><strong>Asignación de Interfaz DHCP:</strong> Configura el archivo <code>/etc/default/isc-dhcp-server</code> estableciendo <code>INTERFACESv4="enp0s8"</code>.</li>
            <li><strong>Bloque Subnet en dhcpd.conf:</strong> Edita <code>/etc/dhcp/dhcpd.conf</code> y agrega la declaración de subred para <code>10.20.0.0</code> con la máscara <code>255.255.255.0</code> y los parámetros indicados en la tabla del escenario.</li>
            <li><strong>Validación de Sintaxis e Inicio:</strong> Ejecuta <code>sudo dhcpd -t -cf /etc/dhcp/dhcpd.conf</code> para comprobar que no existan errores de sintaxis y luego reinicia el servicio con <code>sudo systemctl restart isc-dhcp-server</code>.</li>
            <li><strong>Verificación y Evidencias:</strong> Conecta un cliente (Windows o Ubuntu Desktop) a la misma red virtual, solicita una IP por DHCP y captura pantalla del resultado de <code>cat /var/lib/dhcp/dhcpd.leases</code> o del comando <code>ip a</code> en el cliente.</li>
          </ol>

          <!-- PREGUNTAS DE COMPROBACIÓN -->
          <div style="background: var(--bg-code); border: 1px solid var(--border-color); border-radius: var(--radius-md); padding: 20px;">
            <h4 style="color: var(--warning-text); margin-bottom: 12px; font-size: 15px; display: flex; align-items: center; gap: 8px;">
              <span>❓</span> Cuestionario de Evaluación Teórica
            </h4>
            <ol style="padding-left: 20px; color: var(--text-muted); line-height: 1.8; font-size: 13.5px;">
              <li>¿Por qué es obligatorio definir una IP estática en el servidor antes de iniciar el servicio DHCP?</li>
              <li>¿Cuál es la diferencia entre el parámetro <code>default-lease-time</code> y <code>max-lease-time</code>?</li>
              <li>Explica brevemente los 4 pasos del proceso DORA de DHCP (<em>Discover, Offer, Request, Acknowledge</em>).</li>
              <li>Si el cortafuegos UFW está activo, ¿qué puerto y protocolo se debe permitir para que los clientes puedan solicitar concesiones IP?</li>
            </ol>
          </div>
        </article>
      </section>

    </main>
  </div>

  <footer>
    Servidor HTTP de Guía DHCP - Ubuntu Server 20.04.4 LTS | Exequiel Miranda
  </footer>

  <script>
    function copyText(text, btn) {
      navigator.clipboard.writeText(text).then(() => {
        const originalText = btn.innerHTML;
        btn.innerHTML = '<span>✓ Copiado</span>';
        btn.style.borderColor = '#10b981';
        btn.style.color = '#10b981';
        setTimeout(() => {
          btn.innerHTML = originalText;
          btn.style.borderColor = '';
          btn.style.color = '';
        }, 2000);
      });
    }

    function toggleStepCompleted(id) {
      const checkbox = document.getElementById('check-step-' + id);
      localStorage.setItem('dhcp_step_' + id, checkbox.checked ? 'true' : 'false');
      updateProgress();
    }

    function updateProgress() {
      let count = 0;
      for (let i = 1; i <= 10; i++) {
        const checkbox = document.getElementById('check-step-' + i);
        if (checkbox) {
          const isDone = localStorage.getItem('dhcp_step_' + i) === 'true';
          checkbox.checked = isDone;
          if (isDone) count++;
        }
      }
      document.getElementById('progress-text').innerText = count + ' / 10';
      document.getElementById('progress-fill').style.width = (count * 10) + '%';
    }

    function updateLiveConfig() {
      const subnet = document.getElementById('gen-subnet').value || '192.168.1.0';
      const netmask = document.getElementById('gen-netmask').value || '255.255.255.0';
      const rstart = document.getElementById('gen-rstart').value || '192.168.1.100';
      const rend = document.getElementById('gen-rend').value || '192.168.1.200';
      const router = document.getElementById('gen-router').value || '192.168.1.1';

      const config = \`subnet \${subnet} netmask \${netmask} {
    range \${rstart} \${rend};
    option routers \${router};
    option subnet-mask \${netmask};
    option domain-name-servers 8.8.8.8, 1.1.1.1;
    default-lease-time 600;
    max-lease-time 7200;
}\`;
      document.getElementById('live-dhcpd-output').innerText = config;
    }

    document.addEventListener('DOMContentLoaded', updateProgress);
  </script>
</body>
</html>`;
}

function escapeHTML(str) {
  return str.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

// Creación del servidor HTTP nativo
const PORT = process.env.PORT || 3000;

const server = http.createServer((req, res) => {
  const parsedUrl = url.parse(req.url, true);

  // Endpoint API REST: Obtener datos de la guía
  if (parsedUrl.pathname === '/api/steps') {
    res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
    res.end(JSON.stringify(dhcpGuideData, null, 2));
    return;
  }

  // Endpoint API REST: Generador de dhcpd.conf
  if (parsedUrl.pathname === '/api/generate-dhcpd') {
    const configStr = generateDhcpdConf(parsedUrl.query);
    res.writeHead(200, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end(configStr);
    return;
  }

  // Endpoint API REST: Generador de Netplan
  if (parsedUrl.pathname === '/api/generate-netplan') {
    const netplanStr = generateNetplanYaml(parsedUrl.query);
    res.writeHead(200, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end(netplanStr);
    return;
  }

  // Servir Interfaz Gráfica Web
  if (parsedUrl.pathname === '/' || parsedUrl.pathname === '/index.html') {
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
    res.end(renderHTML());
    return;
  }

  // 404
  res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
  res.end('404 Recurso no encontrado');
});

server.listen(PORT, () => {
  console.log(`Servidor de Guía DHCP iniciado exitosamente en http://localhost:${PORT}`);
  console.log(`- Interfaz Web disponible en: http://localhost:${PORT}`);
  console.log(`- API REST de pasos: http://localhost:${PORT}/api/steps`);
  console.log(`- Generador DHCP: http://localhost:${PORT}/api/generate-dhcpd`);
});
