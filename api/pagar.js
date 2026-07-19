const { MercadoPagoConfig, Preference } = require('mercadopago');

module.exports = async (req, res) => {
  try {
    const client = new MercadoPagoConfig({ accessToken: process.env.MP_ACCESS_TOKEN });
    const preference = new Preference(client);

    const host = req.headers['x-forwarded-host'] || req.headers.host;

    const result = await preference.create({
      body: {
        items: [
          {
            title: 'Ebook - Tu catálogo sin comisiones',
            quantity: 1,
            unit_price: 9999,
            currency_id: 'ARS',
          },
        ],
        notification_url: `https://${host}/api/webhook`,
        back_urls: {
          success: `https://${host}/gracias.html`,
          failure: `https://${host}/`,
          pending: `https://${host}/`,
        },
        auto_return: 'approved',
      },
    });

    res.writeHead(302, { Location: result.init_point });
    res.end();
  } catch (err) {
    console.error('Error creando preferencia de pago:', err);
    res.status(500).send('No se pudo generar el link de pago. Intentá de nuevo en unos minutos.');
  }
};
