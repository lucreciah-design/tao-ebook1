const { MercadoPagoConfig, Payment } = require('mercadopago');
const { Resend } = require('resend');
const fs = require('fs');
const path = require('path');

module.exports = async (req, res) => {
  try {
    const paymentId =
      (req.query && req.query['data.id']) ||
      (req.body && req.body.data && req.body.data.id) ||
      (req.query && req.query.id);

    if (!paymentId) {
      // Mercado Pago manda distintos tipos de notificación; si no trae un id de pago, no hacemos nada.
      return res.status(200).send('OK');
    }

    const client = new MercadoPagoConfig({ accessToken: process.env.MP_ACCESS_TOKEN });
    const paymentClient = new Payment(client);
    const payment = await paymentClient.get({ id: paymentId });

    if (payment.status === 'approved') {
      const buyerEmail = payment.payer && payment.payer.email;

      if (buyerEmail) {
        const resend = new Resend(process.env.RESEND_API_KEY);
        const pdfPath = path.join(process.cwd(), 'ebooks', 'tu-catalogo-sin-comisiones.pdf');
        const pdfBuffer = fs.readFileSync(pdfPath);

        await resend.emails.send({
          from: 'Tao Creando <onboarding@resend.dev>',
          to: buyerEmail,
          subject: 'Tu ebook: Tu catálogo sin comisiones 🎉',
          html: `
            <p>¡Hola!</p>
            <p>Gracias por tu compra. Te dejamos adjunta tu guía <strong>"Tu catálogo sin comisiones"</strong>.</p>
            <p>Si no la ves en tu bandeja de entrada, revisá la carpeta de spam o promociones.</p>
            <p>Cualquier duda, escribinos a tao.creando@gmail.com.</p>
            <p>— Tao · Creando</p>
          `,
          attachments: [
            {
              filename: 'Tu catalogo sin comisiones - ebook.pdf',
              content: pdfBuffer.toString('base64'),
            },
          ],
        });
      }
    }

    // Siempre respondemos 200 para que Mercado Pago no reintente de más.
    res.status(200).send('OK');
  } catch (err) {
    console.error('Error procesando webhook de pago:', err);
    res.status(200).send('OK');
  }
};
