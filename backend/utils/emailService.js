const axios = require('axios');

const MAILER_API_URL = 'https://smtp.maileroo.com/api/v2/emails';

async function sendContactEmail(data) {
    const apiKey = process.env.MAILEROO_API_KEY;
    const fromEmail = process.env.MAILEROO_FROM_EMAIL;
    const recipientEmail = process.env.FORM_RECEPIENT_EMAIL;

    if (!apiKey || !fromEmail || !recipientEmail) {
        console.error('Maileroo configuration missing. Please check your .env file.');
        return;
    }

    const { name, email, subject, message } = data;

    const mailData = {
        from: {
            address: fromEmail,
            display_name: 'Herdiansah Website',
        },
        to: [
            {
                address: recipientEmail,
                display_name: 'Admin',
            },
        ],
        reply_to: [
            {
                address: email,
                display_name: name
            }
        ],
        subject: `Website Contact Message: ${subject}`,
        html: `
      <h2>New Contact Message</h2>
      <p><strong>From:</strong> ${name} (${email})</p>
      <p><strong>Subject:</strong> ${subject}</p>
      <hr>
      <h3>Message:</h3>
      <p>${message.replace(/\n/g, '<br>')}</p>
      <hr>
      <p><small>This email was sent from herdiansah.com website contact form.</small></p>
    `,
    };

    try {
        await axios.post(MAILER_API_URL, mailData, {
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${apiKey}`,
            },
        });
        console.log(`Contact email sent from ${email}`);
        return true;
    } catch (error) {
        console.error('Failed to send contact email:', error.response ? error.response.data : error.message);
        return false;
    }
}

module.exports = {
    sendContactEmail,
};
