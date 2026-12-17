# Contact form spam protection

The contact form requires a Google reCAPTCHA v2 Checkbox response, includes a
hidden honeypot, and prevents duplicate submissions while a send is in progress.
It pauses sending if the site key is missing or verification fails. CAPTCHA is
reset after each send attempt because tokens expire and cannot be reused.

## Required setup before release

1. Register a **reCAPTCHA v2 → I'm not a robot Checkbox** site at
   https://www.google.com/recaptcha/admin/create. Add `ormusicevents.com` and
   `www.ormusicevents.com`. Add `localhost` only if local testing is needed.
2. The public **site key** is configured as
   `REACT_APP_CONTACT_RECAPTCHA_SITE_KEY` in `netlify.toml`. If the key changes,
   update that value and `.env.example`. For local development, copy `.env.example`
   to `.env.local`. The production key only works on its registered domains.
3. In EmailJS, open contact template `template_98bu8bi`, select **Settings**, enable
   **reCAPTCHA V2 verification**, enter the **secret key**, and save. Never put the
   secret key in React environment variables or source control.
4. Rebuild and deploy the site after setting the public key. Test an actual message
   after solving the challenge. Confirm the contact template rejects requests
   without a CAPTCHA response. Also check expiration, retry after a failed send,
   and small-screen layout.

The EmailJS template setting is essential: browser checks alone can be bypassed
by requests made directly to EmailJS. The booking/cart flow uses a separate
template and is not changed here. This reduces automated form spam; it cannot
prevent messages sent directly to the publicly listed email address.

Reference: https://www.emailjs.com/docs/user-guide/adding-captcha-verification/
