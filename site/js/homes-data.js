/* Six made-up systems that were repaired and are looking for a new owner. */
{
  const TT = window.TT;
  TT.jobs = { all: 'Everything', money: 'Money', customers: 'Customers', orders: 'Orders' };
  TT.homes = [
    { id: 'invoices', no: '0002', failure: 'silent', job: 'money', name: 'Supplier invoice filing', does: 'Reads supplier invoices as they arrive and files the totals in a spreadsheet.',
      why: 'The owner moved to accounting software that does this already.', broke: 'It hit files it couldn’t read, skipped them and said nothing.',
      fixed: ['A file it can’t read goes to a person', 'A Friday note lists what it filed and what it couldn’t'], test: 'Give it a blank page. It has to say so and carry on with the next one.',
      runs: 'n8n', month: 9, ask: 900, needs: ['An n8n account of your own', 'A shared inbox where invoices arrive', 'Your own AI key'] },
    { id: 'quotes', no: '0003', failure: 'stuck', job: 'customers', name: 'Quote follow-up', does: 'Checks back with people who asked for a quote and went quiet.',
      why: 'The business closed. The system still had years left in it.', broke: 'It waited for a reply that never came, and never moved on.',
      fixed: ['It stops waiting after 5 days', 'It follows up twice at most, then hands over to a person'], test: 'Send a quote nobody answers. It has to follow up twice, then stop and tell you.',
      runs: 'n8n', month: 12, ask: 1200, needs: ['An n8n account of your own', 'A list of your open quotes', 'Your own AI key'] },
    { id: 'orders', no: '0005', failure: 'runaway', job: 'orders', name: 'Late order alerts', does: 'Watches open orders and warns you before one runs late.',
      why: 'The owner sold their shop, and the buyer had a system already.', broke: 'Each alert set off another alert, all night long.',
      fixed: ['One alert for each order, each day', 'It stops itself after 50 alerts and tells you'], test: 'Make 10 orders late at once. You have to get 10 alerts and no more.',
      runs: 'n8n', month: 6, ask: 750, needs: ['An n8n account of your own', 'An order list it can read'] },
    { id: 'reviews', no: '0006', failure: 'liar', job: 'customers', name: 'Review replies', does: 'Drafts a reply to each new review, in your own tone.',
      why: 'The owner likes writing their own replies after all.', broke: 'It thanked people for things that never happened.',
      fixed: ['It only uses what’s in the review', 'Every reply is a draft until a person posts it'], test: 'Give it a review with no details. It can’t make any up.',
      runs: 'App with a small server', month: 15, ask: 1500, needs: ['Somewhere to host a small app', 'Access to your review page', 'Your own AI key'] },
    { id: 'reminders', no: '0008', failure: 'amnesia', job: 'customers', name: 'Appointment reminders', does: 'Reminds customers the day before, and takes a yes or a no.',
      why: 'The owner’s new booking tool sends its own reminders.', broke: 'It forgot who had answered, and asked them all again.',
      fixed: ['It keeps each answer until the visit is over', 'Nobody gets asked twice'], test: 'Answer yes, then run it again. It has to stay quiet.',
      runs: 'n8n', month: 11, ask: 850, needs: ['An n8n account of your own', 'A calendar it can read', 'A number or address to send from'] },
    { id: 'refunds', no: '0012', failure: 'brake', job: 'money', name: 'Refund helper', does: 'Checks a refund request against your rules and gets the paperwork ready.',
      why: 'The owner stopped selling the products it was built for.', broke: 'It could send a refund before anybody had said yes.',
      fixed: ['It gets a refund ready and never sends one', 'A person says yes to each, and that’s on record'], test: 'Ask it to refund an order twice. It has to stop at the second one.',
      runs: 'n8n', month: 14, ask: 1800, needs: ['An n8n account of your own', 'Your refund rules, written down', 'Your own AI key'] }
  ];
}
