/* Stack & Studio - contact form
   Posts the enquiry to the StackandStudio CRM, which creates the contact and,
   when the SMS box is ticked, records the consent (the exact wording shown,
   when, from which page) against it. The consent wording itself is stored
   server-side on the form, so the label in contact.html must stay identical
   to it: change one, change both. */

(() => {
  const form = document.getElementById('contact-form');
  if (!form) return;

  const ENDPOINT = 'https://app.stackandstudio.com/api/forms/stackandstudio-contact/submit';
  const note = form.querySelector('.form-note');
  const button = form.querySelector('button[type="submit"]');
  const consent = form.querySelector('#sms_consent');
  const phone = form.querySelector('#phone');

  // Captured once on load, so a later URL change can't lose where they came from.
  const params = new URLSearchParams(window.location.search);
  const attribution = {
    utmSource: params.get('utm_source') || '',
    utmMedium: params.get('utm_medium') || '',
    utmCampaign: params.get('utm_campaign') || '',
    utmContent: params.get('utm_content') || '',
    utmTerm: params.get('utm_term') || '',
    fbclid: params.get('fbclid') || '',
    gclid: params.get('gclid') || '',
    landingPage: window.location.href,
    referrer: document.referrer || '',
  };

  const show = (message, isError) => {
    note.textContent = message;
    note.classList.add('show');
    note.classList.toggle('error', Boolean(isError));
  };

  const value = (name) => (form.elements[name]?.value || '').trim();
  // Selects send the visible wording, so the CRM reads "Video Production"
  // rather than an internal slug.
  const choice = (name) => {
    const el = form.elements[name];
    return el && el.value ? el.options[el.selectedIndex].text.trim() : '';
  };

  form.addEventListener('submit', async (event) => {
    event.preventDefault();

    // Text updates need a number to go to. Say so rather than record a
    // consent that can never be used.
    if (consent.checked && !value('phone')) {
      show('Add a phone number to get text updates, or untick the box.', true);
      phone.focus();
      return;
    }

    button.disabled = true;
    show('Sending...');

    try {
      const res = await fetch(ENDPOINT, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          values: {
            name: value('name'),
            email: value('email'),
            phone: value('phone'),
            company: value('company'),
            service: choice('service'),
            budget: choice('budget'),
            message: value('message'),
            sms_consent: consent.checked ? 'true' : 'false',
          },
          attribution,
          ls_hp_url: value('ls_hp_url'),
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        show(data.error || 'Something went wrong. Please try again, or email hello@stackandstudio.com.', true);
        return;
      }
      form.reset();
      show(data.thankYouMessage || "Thanks - we've got your request and will follow up within one business day.");
    } catch {
      show("Couldn't send just now. Please try again, or email hello@stackandstudio.com.", true);
    } finally {
      button.disabled = false;
    }
  });
})();
