//
// E-mail de redefinição de senha com identidade da Delfos — 16/12/2026.
// Mesmo padrão do CRM (projectId 57227), que é o que entrega na caixa do João.
// Antes deste hook o assunto era o genérico "Redefina sua senha" e remetente
// da plataforma — ficava fácil de perder no spam.
//
onMailerRecordPasswordResetSend((e) => {
  const siteUrl = (
    $os.getenv('SITE_URL') ||
    $secrets.get('SITE_URL') ||
    'https://delfos-licitacoes-f2195.goskip.app'
  )
    .trim()
    .replace(/\/+$/, '')

  const token = e.meta && e.meta.token ? e.meta.token : ''
  const resetUrl = token ? siteUrl + '/reset-password?token=' + encodeURIComponent(token) : ''

  const nome = String(e.record.getString('name') || 'Colaborador')

  e.message.subject = 'Redefinição de senha — Delfos Licitações'

  const html =
    '<div style="font-family:sans-serif;max-width:600px;margin:0 auto;padding:24px;border:1px solid #e5e7eb;border-radius:12px;background:#ffffff;">' +
    '<div style="text-align:center;margin-bottom:24px;">' +
    '<h2 style="color:#166534;margin:0;font-size:22px;">Delfos Engenharia &amp; Energia Solar</h2>' +
    '<p style="color:#6b7280;font-size:13px;margin-top:4px;">Radar de Licitações</p>' +
    '</div>' +
    '<p style="font-size:15px;color:#1f2937;">Olá, <strong>' +
    nome +
    '</strong>,</p>' +
    '<p style="font-size:14px;color:#4b5563;line-height:1.5;">Recebemos um pedido para redefinir a senha de acesso ao Delfos Licitações.</p>' +
    (resetUrl
      ? '<div style="text-align:center;margin:30px 0;">' +
        '<a href="' +
        resetUrl +
        '" style="background-color:#16A34A;color:#ffffff;padding:12px 24px;text-decoration:none;border-radius:8px;font-weight:bold;font-size:15px;display:inline-block;">Criar nova senha</a>' +
        '</div>' +
        '<p style="font-size:11px;color:#9ca3af;word-break:break-all;">Se o botão não funcionar, copie este link:<br/>' +
        resetUrl +
        '</p>'
      : '<p style="font-size:13px;color:#b45309;">Não foi possível montar o link. Use &quot;Esqueci minha senha&quot; na tela de login.</p>') +
    '<p style="font-size:12px;color:#6b7280;margin-top:24px;border-top:1px solid #f3f4f6;padding-top:14px;">Se você não pediu a troca, ignore este e-mail — sua senha continua a mesma. O link vale por pouco tempo.</p>' +
    '<p style="font-size:11px;color:#9ca3af;text-align:center;margin-top:20px;">Delfos Engenharia — Erechim / RS</p>' +
    '</div>'

  e.message.html = html
  e.next()
})
