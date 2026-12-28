/* Every example on this page is made up. */
{
  const TT = window.TT;
  TT.families = {
    loop: { name: 'Loop and control', shape: 'Round top, worn ring' },
    tools: { name: 'Tools', shape: 'Square top, one notch' },
    state: { name: 'Memory', shape: 'Slabs that slipped' },
    trust: { name: 'Trust and safety', shape: 'Tall, one clean crack' },
    setup: { name: 'Setup', shape: 'Low, wide block' }
  };
  TT.failures = [
    { id: 'runaway', family: 'loop', name: 'Runaway loop', lines: ['Runaway', 'loop'], means: 'It kept calling itself, and nothing told it to stop.', sign: 'The bill climbs while nothing gets finished.' },
    { id: 'silent', family: 'tools', name: 'Silent tool failure', lines: ['Silent', 'tool', 'failure'], means: 'A tool it depends on broke, and it never told anyone.', sign: 'Everything looks fine, and the numbers are a week old.' },
    { id: 'collapse', family: 'state', name: 'Context collapse', lines: ['Context', 'collapse'], means: 'It took in so much that it lost hold of what you asked for.', sign: 'Long jobs start well and end somewhere else.' },
    { id: 'liar', family: 'trust', name: 'Confident liar', lines: ['Confident', 'liar'], means: 'It gave a wrong answer and sounded sure of it.', sign: 'People stopped checking its work because it reads so well.' },
    { id: 'key', family: 'setup', name: 'Exposed key', lines: ['Exposed key'], means: 'A password or key was left where other people could read it.', sign: 'A charge or a login shows up nobody can explain.' },
    { id: 'stuck', family: 'loop', name: 'Stuck agent', lines: ['Stuck', 'agent'], means: 'It takes the same step over and over and never reaches the next one.', sign: 'The job always says it’s nearly done.' },
    { id: 'phantom', family: 'tools', name: 'Tool hallucination', lines: ['Tool', 'hallucination'], means: 'It called a tool that doesn’t exist, then carried on as if it had worked.', sign: 'It reports work that no other system has a record of.' },
    { id: 'amnesia', family: 'state', name: 'Amnesia bug', lines: ['Amnesia', 'bug'], means: 'It forgets what it knew between one step and the next.', sign: 'It asks a customer the same question twice.' },
    { id: 'brake', family: 'trust', name: 'No human brake', lines: ['No', 'human', 'brake'], means: 'It could do something serious without a person saying yes first.', sign: 'You hear about it after it has happened.' }
  ];
  TT.failure = (id) => TT.failures.find((f) => f.id === id);

  TT.steps = [
    { name: 'New overdue invoice', say: 'This part works. It starts once for each late invoice.' },
    { name: 'Write the reminder', say: 'The writing is fine. It just keeps being asked to do it again.' },
    { name: 'Check the tone', say: 'You’re close. This step is fussy, and that feeds the problem. The next step is what lets it run.' },
    { name: 'Good enough?', say: 'That’s the one. A no sends the reminder back to be rewritten, and nothing counts the tries.', fault: true },
    { name: 'Send the email', say: 'It rarely gets this far. That’s what the owner noticed, and the cause sits earlier.' }
  ];

  TT.endings = {
    revive: { name: 'Revive', what: 'We repair it and test it again.', next: 'It comes back to you with the missing limit in place.', cost: '$750 for a repair this size, less the $199 checkup. You would say yes before any work starts.', honest: 'Some systems cost more to fix than they are worth. The verdict would say so.' },
    sell: { name: 'Sell', what: 'We look for a new owner.', next: 'We repair it and test it first. Then it goes on the new homes page, with what broke and what we fixed.', cost: 'Not open yet, so there’s no price.', honest: 'We can’t promise that anyone will buy it.' },
    retire: { name: 'Retire', what: 'We shut it down safely.', next: 'We save the parts worth keeping, then switch it off in the right order.', cost: '$450, less the $199 checkup.', honest: 'The work it was doing will need another home.' }
  };
}
