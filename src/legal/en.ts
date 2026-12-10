import type { LegalDoc } from './types'

// TEMPLATE TEXT. Must be reviewed by a lawyer licensed in Florida before publishing.
export const en: Record<string, LegalDoc> = {
  privacy: {
    title: 'Privacy Policy',
    intro: 'This policy explains what personal information {brand} ("we", "us") collects through this website, why, and the choices you have. It applies to visitors of the website and to people who contact us about an event.',
    sections: [
      { h: 'Who we are', p: ['{legalName}, operating as {brand}, based in {state}, {country}. Business address: {address}. Contact for privacy questions: {email}.'] },
      { h: 'Information we collect', p: [
        'Information you give us when you send the contact form:',
        '- Name, email address and, if you choose, phone number',
        '- Type of event, approximate date, estimated number of guests and your message',
        '- Your agreement to this policy and the date it was given',
        'Information collected automatically: our hosting provider records technical data needed to deliver and protect the site, such as IP address, browser type and the time of the request. We store a one-way hash of the IP address with contact messages to prevent abuse. We do not use advertising or analytics cookies unless you accept them (see the Cookie Policy).',
      ] },
      { h: 'How we use it', p: [
        '- To answer your enquiry and plan your event if you hire us',
        '- To keep records of our communications',
        '- To protect the website against spam and abuse',
        '- To comply with legal obligations',
        'We will not send you marketing emails unless you ask for them. Any marketing email will identify us, include our postal address and offer a one-click way to unsubscribe, as required by the CAN-SPAM Act.',
      ] },
      { h: 'Who we share it with', p: [
        'We do not sell or share your personal information for cross-context behavioral advertising, and we have not done so in the past 12 months.',
        'We use service providers who process data only on our instructions:',
        '- Cloudflare (website hosting and security)',
        '- Supabase (secure database where contact messages are stored)',
        '- Resend and Google Gmail (delivery of the contact message to our inbox)',
        'When you hire us, we share with event suppliers (venues, florists, caterers) only the details they need to deliver your event. We may disclose information if required by law.',
      ] },
      { h: 'How long we keep it', p: ['Enquiries that do not become a booking are deleted after 24 months. Client records are kept for as long as needed for the contract and for tax and legal purposes (generally up to 7 years).'] },
      { h: 'Security', p: ['Data travels encrypted (HTTPS) and is stored with access restricted to authorized staff. No method is 100% secure; if a breach affecting your personal information occurs, we will notify you as required by Florida law (section 501.171, Florida Statutes).'] },
      { h: 'Your choices and rights', p: [
        'You can ask us to access, correct or delete your personal information, or to stop contacting you, by writing to {email}. We will answer within 45 days.',
        'California residents: you have the rights described in the California Consumer Privacy Act (CCPA/CPRA), including to know, delete, correct and opt out of sale or sharing. We do not sell or share personal information.',
        'Visitors from the European Union or United Kingdom: we rely on your consent (contact form and optional cookies) and on our legitimate interest in replying to you. You may also complain to your local data protection authority. Data is processed in the United States.',
        'We will not discriminate against you for exercising your rights.',
      ] },
      { h: 'Do Not Track and Global Privacy Control', p: ['We do not track you across other websites. We honor the Global Privacy Control (GPC) signal as a request to reject optional cookies.'] },
      { h: 'Children', p: ['This website is not directed to children under 13 and we do not knowingly collect their personal information (COPPA). When we plan a children\'s birthday or a quinceañera, we deal only with the parent or guardian.'] },
      { h: 'Changes', p: ['We will post any change on this page with a new effective date.'] },
    ],
  },
  terms: {
    title: 'Terms of Use',
    intro: 'By using this website you agree to these terms. Please read them carefully.',
    sections: [
      { h: 'About us', p: ['This website is operated by {legalName}, doing business as {brand}, in {state}, {country}. Contact: {email}. Business address: {address}.'] },
      { h: 'Use of the website', p: ['You may use this website for personal, non-commercial purposes: to learn about our services and to contact us. You agree not to misuse it, send spam, attempt to gain unauthorized access or interfere with its operation.'] },
      { h: 'Information on the website', p: ['Content is provided for general information. Services, availability and prices are confirmed only in a written proposal or contract signed by both parties. Photographs on this website are illustrative and may not show events produced by us.'] },
      { h: 'Intellectual property', p: ['The {brand} name, logo, texts, design and images are owned by or licensed to us and may not be copied or used without written permission.'] },
      { h: 'Enquiries are not bookings', p: ['Sending the contact form does not create a contract or reserve a date. A booking exists only when a service agreement is signed and any required deposit is paid.'] },
      { h: 'Links to other sites', p: ['We are not responsible for the content or privacy practices of websites we link to.'] },
      { h: 'Disclaimer and limitation of liability', p: ['The website is provided "as is". To the maximum extent permitted by law, we are not liable for indirect or consequential damages arising from use of the website. Nothing in these terms limits rights you have under the Florida Deceptive and Unfair Trade Practices Act or other laws that cannot be waived.'] },
      { h: 'Governing law', p: ['These terms are governed by the laws of the State of {state}. Any dispute will be resolved in the state or federal courts located in {county}, {state}.'] },
      { h: 'Changes', p: ['We may update these terms; the effective date shows the latest version.'] },
    ],
  },
  cookies: {
    title: 'Cookie Policy',
    intro: 'Cookies and similar technologies (such as local storage) are small pieces of data saved in your browser. This page lists the ones this website uses and how to control them.',
    sections: [
      { h: 'Strictly necessary', p: [
        'Always active, because the site cannot work properly without them. They do not track you.',
        '- heravel-consent (local storage): remembers your cookie choices, 12 months',
        '- heravel-lang (local storage): remembers the language you selected, until you clear it',
        '- Cloudflare security cookies (such as __cf_bm), set only when needed to block bots, up to 30 minutes',
      ] },
      { h: 'Analytics', p: ['Not used at the moment. If we add privacy-friendly analytics in the future, they will load only after you accept them here.'] },
      { h: 'Marketing', p: ['Not used. We do not use advertising pixels or social media trackers.'] },
      { h: 'Fonts and third parties', p: ['Fonts are served from our own website, so no request is sent to third parties when you load a page.'] },
      { h: 'Managing your choices', p: ['You can change your choices at any time with "Cookie settings" at the bottom of every page, or by clearing your browser\'s site data. We honor the Global Privacy Control (GPC) signal.'] },
    ],
  },
  accessibility: {
    title: 'Accessibility Statement',
    intro: '{brand} wants everyone to be able to use this website, including people with disabilities.',
    sections: [
      { h: 'Our goal', p: ['We aim to meet the Web Content Accessibility Guidelines (WCAG) 2.1, level AA, which is the reference standard used under the Americans with Disabilities Act (ADA).'] },
      { h: 'What we do', p: [
        '- Text and background colors chosen for readable contrast',
        '- Full keyboard navigation with visible focus',
        '- Labels on every form field and descriptive page titles',
        '- Animations that switch off when your device asks for reduced motion',
        '- Pages that adapt to phones, tablets and zoom up to 200%',
      ] },
      { h: 'Feedback', p: ['If you find a barrier or need information in another format, write to {email}. We will reply within 5 business days and offer an alternative way to get the information or service.'] },
      { h: 'Ongoing work', p: ['We review the site regularly and when we add new content. This statement was last reviewed on {effectiveDate}.'] },
    ],
  },
  notice: {
    title: 'Legal Notice',
    intro: 'Identification of the owner of this website and general conditions of its content.',
    sections: [
      { h: 'Website owner', p: [
        '- Business name: {legalName}, doing business as {brand}',
        '- Business address: {address}',
        '- Email: {email}',
        '- Phone: {phone}',
        '- Website: {website}',
        '- Jurisdiction: {county}, {state}, {country}',
      ] },
      { h: 'Purpose of the website', p: ['This website presents the event planning and design services of {brand} and lets visitors contact us or request an estimate. It does not sell products online.'] },
      { h: 'Intellectual property', p: ['The name, logo, texts, photographs and design of this website belong to {brand} or are used under licence. Reproducing them in whole or in part requires our written permission.'] },
      { h: 'Responsibility for content', p: ['We review the content of this website with care, but it is informative and may change without notice. Prices shown by the estimate calculator are approximate and are confirmed only in a signed proposal.'] },
      { h: 'Applicable law', p: ['This website and these conditions are governed by the laws of the State of {state}, United States. Disputes will be heard by the courts of {county}, {state}.'] },
    ],
  },
}
