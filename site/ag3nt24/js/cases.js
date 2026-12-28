/* Four made-up systems a visitor can bring to town, and the 24 roles. */
{
  const D = (window.TTD = {});
  D.FEE = 199;
  D.cases = {
    invoice: {
      no: '0007', job: 'money', month: 10, ask: 1100, title: 'Invoice reminders', file: 'invoice-reminders.json', hook: 'It keeps rewriting the same email.',
      purpose: 'Remind clients about unpaid invoices', shape: 'It keeps rewriting the same reminder',
      steps: ['New overdue invoice', 'Write the reminder', 'Check the tone', 'Good enough?', 'Send the email'], fault: 3,
      secrets: [['A key in “Write the reminder”', 'sk-demo-4f9a-not-real', '[key masked]'], ['An address in the saved test data', 'dana@example.com', '[email masked]']],
      failure: { family: 'loop', name: 'Runaway loop', lines: ['Runaway', 'loop'] }, stone: 'It kept calling itself, and nothing told it to stop.',
      verdict: 'revive', say: 'Your invoice reminders are worth fixing. One missing limit is doing the damage.',
      where: 'The step called “Good enough?”', what: 'A failed tone check sends the reminder back to be rewritten, and nothing counts the tries.',
      unsafe: 'One key was saved in the file, and one way in is open to anyone. We masked the key. Please replace it anyway.', missing: 'A limit on how many times it can try',
      size: 'Standard repair', price: 750, test: 'Give it a reminder that can never pass. It has to stop after 3 tries and say so.',
      fixed: ['It stops after 3 tries', 'It tells you when it gives up', 'The open way in is closed', 'The key is out of the file'],
      worst: 'The client pays for a repair that doesn’t hold.', parts: [14, 4, 2, 1, 2], tries: 'has no try limit'
    },
    crm: {
      no: '0009', job: 'customers', month: 8, ask: 700, title: 'CRM updates', file: 'crm-updates.json', hook: 'It says “done” and nothing was saved.',
      purpose: 'Save new enquiries to our customer list', shape: 'It says done, but half the contacts are missing',
      steps: ['New form reply', 'Read the reply', 'Find the contact', 'Save to the CRM', 'Tell the team'], fault: 3,
      secrets: [['A login in “Save to the CRM”', 'token-demo-77c1-not-real', '[login masked]'], ['A phone number in the saved test data', '555-0142', '[phone masked]']],
      failure: { family: 'tools', name: 'Silent tool failure', lines: ['Silent', 'tool', 'failure'] }, stone: 'A tool it depends on broke, and it never told anyone.',
      verdict: 'revive', say: 'This one does its job until the CRM says no. Then it carries on as if nothing happened.',
      where: 'The step called “Save to the CRM”', what: 'When a save is refused, the step ignores it and the team is still told “done”.',
      unsafe: 'One login was saved in the file. We masked it. Please replace it anyway.', missing: 'Anything that notices a failed save',
      size: 'Small repair', price: 450, test: 'Make the CRM refuse a save. The team has to hear about it, and nobody gets told “done”.',
      fixed: ['A refused save is tried once more', 'The team hears when it still fails', 'The login is out of the file'],
      worst: 'A new customer writes in and nobody calls back.', parts: [17, 2, 1, 1, 1], tries: 'hides a failed save'
    },
    booking: {
      no: '0011', job: 'customers', month: 18, ask: 1600, title: 'Booking app', kind: 'app', file: 'booking-app.zip', hook: 'It works, but the AI bill tripled.',
      purpose: 'Let customers book a haircut and ask questions', shape: 'It works, but the AI bill tripled and nobody knows why',
      steps: ['Customer opens the page', 'AI helper answers questions', 'Customer picks a time', 'Save the booking', 'Send the reminder'], fault: 1,
      secrets: [['An AI key in the page every visitor downloads', 'sk-demo-91ce-not-real', '[key masked]'], ['A customer’s number in the test data', '555-0188', '[phone masked]']],
      failure: { family: 'setup', name: 'Exposed key', lines: ['Exposed key'] }, stone: 'A key was left where other people could read it.',
      verdict: 'revive', say: 'The app is fine. Its AI key is out in the open, and somebody else is spending your money.',
      where: 'The part called “AI helper answers questions”', what: 'The key goes to every visitor’s browser, so anyone can copy it and use it on your bill.',
      unsafe: 'The key is public right now. Turn it off today, before any repair.', missing: 'A private place for the key, and a spending limit',
      size: 'Standard repair', price: 750, test: 'Open the page as a stranger and look for the key. It can’t be there, and the helper still has to answer.',
      fixed: ['The key stays on the server', 'The AI helper has a daily spending limit', 'The old key is off and a new one is in place'],
      worst: 'The client pays for a repair, and the old key still works.', parts: [23, 4, 2, 1, 2], tries: 'sends its key to every visitor'
    },
    digest: {
      no: '0010', title: 'Weekly digest', file: 'weekly-digest.json', hook: 'It runs every Monday and nobody opens it.',
      purpose: 'Keep the team up to date on orders', shape: 'It runs fine, and nobody reads it',
      steps: ['Every Monday at 8', 'Collect industry news', 'Write a summary', 'Email the team'], fault: 1,
      secrets: [['A key in “Collect industry news”', 'news-demo-21b8-not-real', '[key masked]'], ['Six staff addresses in “Email the team”', 'team@example.com and 5 more', '[emails masked]']],
      failure: { family: 'setup', name: 'Wrong problem', lines: ['Wrong problem'] }, stone: 'It was built well, for a job nobody needed done.',
      verdict: 'retire', say: 'Nothing here is broken. You asked for news about orders, and it sends news about your industry.',
      where: 'The step called “Collect industry news”', what: 'It reads news sites and never looks at your orders, so the email can’t answer what your team asks.',
      unsafe: 'One key was saved in the file. We masked it. Please replace it anyway.', missing: 'Any link to your orders',
      size: 'Large repair', price: 1750, test: 'Ask it which orders are late. The answer has to match the order list.',
      fixed: ['It reads your orders, not the news', 'It lists late orders first', 'The key is out of the file'],
      worst: 'The team loses an email that somebody did rely on.', parts: [11, 1, 1, 1, 1], tries: 'never reads the orders'
    }
  };
  D.SHUTDOWN = 450;
  D.checks = ['I read all of it, and I can say why it reaches this ending.', 'Every claim points to a step I can find in the file.', 'I know what a wrong verdict would cost this client, and how I’d correct it.'];
  D.kinds = [['Good', 'Steps that work', '#dfe3e8'], ['Messy', 'Old parts and loose ends', '#f2b95c'], ['Bad', 'Unsafe parts', '#ff6a52'], ['Private', 'Client details, set aside', '#b4c6da'], ['Missing', 'Parts that should be there', '#e0aaa0']];
  D.roles = [['Chon-Ji', 'Systems architecture'], ['Dan-Gun', 'Legacy code archaeology'], ['Do-San', 'Data engineering and migration'], ['Won-Hyo', 'Requirements and domain modeling'], ['Yul-Gok', 'Formal methods and verification'], ['Joong-Gun', 'Security engineering'], ['Toi-Gye', 'Knowledge management'], ['Hwa-Rang', 'Program and delivery coordination'], ['Choong-Moo', 'Reliability engineering'], ['Kwang-Gae', 'Cloud and container platform'], ['Po-Eun', 'Interface and contract governance'], ['Ge-Baek', 'Test engineering'], ['Eui-Am', 'Cost engineering and FinOps'], ['Choong-Jang', 'Release engineering and change control'], ['Juche', 'Human factors and operator experience'], ['Sam-Il', 'Regulatory and compliance'], ['Yoo-Sin', 'Performance engineering'], ['Choi-Yong', 'Incident response and forensics'], ['Yon-Gae', 'Network and protocol engineering'], ['Ul-Ji', 'Adversarial testing'], ['Moon-Moo', 'Observability and telemetry'], ['So-San', 'Business continuity and disaster recovery'], ['Se-Jong', 'Data standards and canonical schema'], ['Tong-Il', 'Integration and synthesis']];
  /* Roles working on real systems today, by name. Add one here and every page that counts them follows. */
  D.working = [];
  D.inService = () => { const n = D.roles.filter(([name]) => D.working.includes(name)).length, all = D.roles.length; return n ? `${n} of the ${all} roles ${n === 1 ? 'is' : 'are'} working on real systems.` : `None of the ${all} roles is working on real systems yet.`; };

  /* A short stand-in code for a record. It changes when any letter changes. */
  D.code = (text) => { let a = 0x811c9dc5, b = 0x1b873593; for (const ch of text) { a = Math.imul(a ^ ch.codePointAt(0), 0x01000193); b = Math.imul(b ^ a, 0x85ebca6b) ^ (b >>> 13); } const s = (n) => (n >>> 0).toString(16).padStart(8, '0'); return `${s(a).slice(0, 4)}-${s(a).slice(4)}-${s(b).slice(0, 4)}`; };
  D.money = (n) => '$' + (n % 1 ? n.toFixed(2) : n.toLocaleString('en-US'));
  D.esc = (t) => String(t).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
}
