import React from "react";
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import emailjs from "@emailjs/browser";
import ContactCaptcha from "./ContactCaptcha";

jest.mock("@emailjs/browser", () => ({ sendForm: jest.fn() }));
process.env.REACT_APP_CONTACT_RECAPTCHA_SITE_KEY = "test-site-key";
const ContactUs = require("./ContactUs").default;

let challenge;
let response;

beforeEach(() => {
  jest.clearAllMocks();
  window.grecaptcha = {
    render: jest.fn((host, options) => {
      challenge = options;
      response = document.createElement("textarea");
      response.name = "g-recaptcha-response";
      host.appendChild(response);
      return 0;
    }),
    reset: jest.fn(),
  };
});

afterEach(() => { delete window.grecaptcha; });

async function openForm() {
  const view = render(<MemoryRouter><ContactUs /></MemoryRouter>);
  await waitFor(() => expect(window.grecaptcha.render).toHaveBeenCalled());
  return view.container.querySelector("form");
}

function solve() {
  act(() => {
    response.value = "verified-token";
    challenge.callback("verified-token");
  });
}

test("blocks unverified submissions, including direct form submit events", async () => {
  const form = await openForm();
  expect(screen.getByRole("button", { name: /send message/i })).toBeDisabled();
  fireEvent.submit(form);
  expect(emailjs.sendForm).not.toHaveBeenCalled();
  expect(screen.getByText("Verification required")).toBeInTheDocument();
});

test("blocks filled honeypots even with a solved CAPTCHA", async () => {
  const form = await openForm();
  solve();
  form.elements.contact_website.value = "spam.example";
  fireEvent.submit(form);
  expect(emailjs.sendForm).not.toHaveBeenCalled();
});

test("sends CAPTCHA response once and requires a fresh challenge afterward", async () => {
  let finish;
  emailjs.sendForm.mockImplementation((service, template, form) => {
    expect(new FormData(form).get("g-recaptcha-response")).toBe("verified-token");
    return new Promise((resolve) => { finish = resolve; });
  });
  const form = await openForm();
  solve();
  fireEvent.submit(form);
  fireEvent.submit(form);
  expect(emailjs.sendForm).toHaveBeenCalledTimes(1);
  await act(async () => finish());
  expect(screen.getByText("Message sent")).toBeInTheDocument();
  expect(screen.getByRole("button", { name: /send message/i })).toBeDisabled();
});

test("expiration and CAPTCHA errors revoke permission to send", async () => {
  await openForm();
  solve();
  act(() => challenge["expired-callback"]());
  expect(screen.getByRole("button", { name: /send message/i })).toBeDisabled();
  solve();
  act(() => challenge["error-callback"]());
  expect(screen.getByRole("button", { name: /send message/i })).toBeDisabled();
});

test("failed sends preserve the message and reset verification", async () => {
  const log = jest.spyOn(console, "error").mockImplementation(() => {});
  emailjs.sendForm.mockRejectedValue(new Error("Network error"));
  const form = await openForm();
  fireEvent.change(screen.getByLabelText("Message"), { target: { value: "Please help" } });
  solve();
  fireEvent.submit(form);
  await screen.findByText("Message not sent");
  expect(screen.getByLabelText("Message")).toHaveValue("Please help");
  expect(screen.getByRole("button", { name: /send message/i })).toBeDisabled();
  log.mockRestore();
});

test("missing configuration offers a phone fallback without loading CAPTCHA", () => {
  render(<ContactCaptcha siteKey="" onVerify={jest.fn()} />);
  expect(screen.getByRole("status")).toHaveTextContent("verification is being set up");
  expect(window.grecaptcha.render).not.toHaveBeenCalled();
});
