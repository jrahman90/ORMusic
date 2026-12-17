import React, { useEffect, useRef, useState } from "react";

let captchaScript;

function loadCaptcha() {
  if (window.grecaptcha?.render) return Promise.resolve(window.grecaptcha);
  if (!captchaScript) {
    captchaScript = new Promise((resolve, reject) => {
      const script = document.createElement("script");
      const timeout = window.setTimeout(() => fail(), 15000);
      const fail = () => {
        window.clearTimeout(timeout);
        delete window.onContactCaptchaLoaded;
        script.remove();
        captchaScript = undefined;
        reject(new Error("Verification could not load"));
      };
      window.onContactCaptchaLoaded = () => {
        window.clearTimeout(timeout);
        delete window.onContactCaptchaLoaded;
        resolve(window.grecaptcha);
      };
      script.src = "https://www.google.com/recaptcha/api.js?onload=onContactCaptchaLoaded&render=explicit";
      script.async = true;
      script.defer = true;
      script.onerror = fail;
      document.head.appendChild(script);
    });
  }
  return captchaScript;
}

export default function ContactCaptcha({ siteKey, onVerify }) {
  const container = useRef(null);
  const [status, setStatus] = useState("Loading verification…");

  useEffect(() => {
    if (!siteKey) return undefined;
    let active = true;
    let widgetId;
    let api;
    const host = document.createElement("div");
    container.current.appendChild(host);

    loadCaptcha().then((captcha) => {
      if (!active) return;
      api = captcha;
      widgetId = api.render(host, {
        sitekey: siteKey,
        size: "compact",
        callback: (token) => {
          if (active) {
            onVerify(token);
            setStatus("");
          }
        },
        "expired-callback": () => {
          if (active) {
            onVerify("");
            setStatus("Verification expired. Please check the box again.");
          }
        },
        "error-callback": () => {
          if (active) {
            onVerify("");
            setStatus("Verification failed. Please reload the page and try again.");
          }
        },
      });
      setStatus("");
    }).catch(() => {
      if (active) {
        onVerify("");
        setStatus("Verification could not load. Please reload the page and try again.");
      }
    });

    return () => {
      active = false;
      if (widgetId !== undefined) api.reset(widgetId);
      host.remove();
    };
  }, [siteKey, onVerify]);

  return (
    <div className="contact-captcha">
      {siteKey ? (
        <>
          <p>Before sending, please confirm you’re human.</p>
          <div ref={container} />
          <p role="status">{status}</p>
        </>
      ) : (
        <p role="status">
          Message verification is being set up. Please call us at{" "}
          <a href="tel:+13475333375">(347) 533-3375</a> for help.
        </p>
      )}
    </div>
  );
}
