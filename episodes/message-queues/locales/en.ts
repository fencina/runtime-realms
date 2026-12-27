import type { EpisodeText } from './text.ts';

export const en: EpisodeText = {
  title: 'The market that remembers every customer',
  summary:
    'How message queues work, told by a castle town market and a real RabbitMQ broker: queues, acknowledgements, prefetch and what happens when a consumer dies.',
  introduction: [
    'It is market day. Adventurers pour through the town gate to buy supplies, faster than the monsters at the stalls can serve them. Nobody shouts orders at a busy stall. They join a line, and the line holds them until someone is free.',
    'A message queue does the same for software. A **producer** hands over a message and moves on. A **consumer** picks it up when it can. Between them stands a **broker**, here RabbitMQ, which keeps the messages. Producer and consumer do not have to run at the same speed, or even at the same time.',
    'Everything that moves below is a recording. We ran the code you can read here against a real RabbitMQ broker and wrote down what happened. Your browser replays it.',
  ],
  experiments: {
    'basic-queue': {
      name: 'One stall',
      question: 'What happens when customers arrive faster than they can be served?',
      steps: {
        opening: {
          title: 'The market opens',
          line: { speaker: 'cashier-1', text: 'Stall is open! One at a time, please.' },
          paragraphs: [
            'Before any message can flow, someone has to set up the market. The code declares an **exchange** called `marketplace`, a **queue** called `checkout.line`, and a **binding** between them for the routing key `checkout`.',
            'Declaring is idempotent. Producer and consumer both do it on startup, so neither depends on the other having started first.',
          ],
        },
        'first-customer': {
          title: 'A customer walks in',
          line: { speaker: 'customer-1', text: 'Three items. No line? Lucky me.' },
          paragraphs: [
            'A customer is a **message**. The producer never puts it straight into a queue: it publishes to the exchange with a routing key, and the exchange passes it to every queue bound for that key.',
            'The goblin is a **consumer**. It was free, so the broker delivered the message at once and processing began.',
          ],
        },
        'line-grows': {
          title: 'The line grows',
          line: {
            speaker: 'customer-2',
            text: 'I am in line. That is all the gate needs to know.',
          },
          paragraphs: [
            'More customers arrive while the goblin is busy. The producer does not wait for them to be served. The queue absorbs the difference.',
            'It does wait for one thing: the **publisher confirm**. With it, the broker says that it has taken responsibility for the message. It says nothing about any consumer.',
          ],
        },
        acknowledge: {
          title: 'Paid, then acknowledged',
          line: { speaker: 'cashier-1', text: 'Paid and packed. Next!' },
          paragraphs: [
            'The coin appears when the work is done: the customer has been charged. Only after that does the consumer send its **acknowledgement**, and the customer leaves.',
            'Until then the broker keeps the message as **unacknowledged**. The order matters. Acknowledge before the work, and a crash in between loses the customer for good.',
          ],
        },
        drain: {
          title: 'The line empties',
          paragraphs: [
            'At its longest, the broker reported {maxReady} messages ready and waiting. The producer finished and exited long before the last customer was served, and nobody was lost.',
            'With a single consumer, all {customers} customers were served in the order they arrived. The next experiment shows why you should not count on that.',
          ],
        },
      },
    },
    'competing-consumers': {
      name: 'Three stalls',
      question: 'Do more consumers keep the order?',
      steps: {
        'three-stalls': {
          title: 'Three stalls, one line',
          line: { speaker: 'cashier-3', text: 'I count slowly. But I count.' },
          paragraphs: [
            'A goblin, a dragon and a mimic now consume from the same queue. These are **competing consumers**: each message goes to one of them, not to all.',
            'They work at different speeds, like services on different machines.',
          ],
        },
        sharing: {
          title: 'Everyone gets a customer',
          line: { speaker: 'customer-1', text: 'A full basket. This may take a while.' },
          paragraphs: [
            'Adding consumers needed no change in the producer. It still publishes to the same exchange and knows nothing about who is listening.',
            'Notice the first customer, with the fullest basket.',
          ],
        },
        overtaking: {
          title: 'Overtaken',
          paragraphs: [
            'Messages **leave the queue** in order. How long each one takes is another matter. Customers with small baskets, or at a fast stall, finish before others who arrived earlier.',
            'Each stall takes a new customer once it has acknowledged the last one. The faster ones therefore come back for more often.',
          ],
        },
        'finish-order': {
          title: 'Delivery order is not completion order',
          line: { speaker: 'customer-1', text: 'First to come, and look at the time.' },
          paragraphs: [
            '`customer-1` arrived first and was number {firstCustomerFinished} of {customers} to finish.',
            'If your messages must be handled in order, for example updates to one account, several consumers on one queue will not give you that. Who serves whom also changes from run to run: record this again and you will see another split.',
          ],
        },
      },
    },
    'prefetch-1': {
      name: 'Prefetch 1',
      question: 'How does work spread between a fast and a slow consumer?',
      steps: {
        'two-speeds': {
          title: 'One fast, one slow',
          line: { speaker: 'cashier-2', text: 'Good things take time.' },
          paragraphs: [
            'The dragon needs six times as long per item as the goblin. All ten customers carry the same basket.',
            'The oval in front of each stall is its **prefetch**: how many unacknowledged messages the broker may leave with that consumer. Here it is 1.',
          ],
        },
        'one-at-a-time': {
          title: 'Everyone else waits in the queue',
          paragraphs: [
            'All ten customers arrive almost at once. Each stall holds one of them, and the broker keeps the rest.',
            'Messages in the queue are **ready**: they can still go to whoever becomes free first. The broker reported up to {maxReady} ready and never more than {maxUnacknowledged} unacknowledged.',
          ],
        },
        'faster-serves-more': {
          title: 'The fast stall serves more',
          line: { speaker: 'cashier-1', text: 'Next! Next! Next!' },
          paragraphs: [
            'Every acknowledgement frees a place, and the broker fills it with the next customer. Nobody computes a fair share. The work flows to whoever finishes.',
          ],
        },
        result: {
          title: 'Uneven, and quick',
          paragraphs: [
            'The goblin served {servedBy1} customers and the dragon {servedBy2}. All ten were done in about {seconds} seconds.',
            'The price of prefetch 1 is a round trip to the broker between messages. Here the work is slow, so it hardly shows. With very short tasks, the consumer would spend much of its time waiting for the next one. Compare this result with the next experiment.',
          ],
        },
      },
    },
    'prefetch-5': {
      name: 'Prefetch 5',
      question: 'Is it better to let consumers take more at once?',
      steps: {
        'five-places': {
          title: 'Room for five',
          line: { speaker: 'cashier-2', text: 'Come closer, all of you. I will get to you.' },
          paragraphs: [
            'The same stalls and the same customers. One number changed: each consumer may now hold five unacknowledged messages.',
          ],
        },
        'handed-over': {
          title: 'The queue is empty, the work is not',
          paragraphs: [
            'The broker handed over all ten customers, five to each stall. It does not know that the dragon is slow. It sees a consumer with free places.',
            'The queue looks empty, but the broker reported up to {maxUnacknowledged} messages unacknowledged. If you only watch the number of ready messages, you miss this backlog.',
          ],
        },
        idle: {
          title: 'A goblin with nothing to do',
          line: { speaker: 'cashier-1', text: 'I could help. They will not let me.' },
          paragraphs: [
            'The goblin has finished, while {leftWhenFirstIdle} customers still stand at the dragon’s stall. They have been delivered. The goblin cannot take them while the dragon is connected and has not given them back.',
          ],
        },
        result: {
          title: 'Same work, more waiting',
          paragraphs: [
            'Each stall served five customers, and all ten were done after about {seconds} seconds.',
            'A higher prefetch is not wrong. It keeps fast consumers busy when messages are small and the network is slow. It hurts when tasks are long or uneven. Start low for slow work, then measure.',
          ],
        },
      },
    },
    'consumer-failure': {
      name: 'A stall goes dark',
      question: 'What happens to a message when its consumer dies?',
      steps: {
        'two-stalls': {
          title: 'An ordinary day',
          line: { speaker: 'cashier-1', text: 'What could go wrong?' },
          paragraphs: [
            'Two equal stalls, prefetch 1. This time the lab will kill the goblin’s process at the worst possible moment.',
          ],
        },
        charged: {
          title: 'The dangerous moment',
          line: { speaker: '{interrupted}', text: 'I have paid. May I go?' },
          paragraphs: [
            'The goblin has just charged `{interrupted}`. The coin is real: a line was written to a file. But the acknowledgement has not been sent.',
            'At this instant only the goblin knows that the work is done.',
          ],
        },
        killed: {
          title: 'The goblin is gone',
          line: { speaker: '{interrupted}', text: 'Hello? Anyone?' },
          paragraphs: [
            'The lab sends `SIGKILL`. The process cannot catch it, clean up or say goodbye. Its connection to the broker closes.',
            'Every message delivered on that connection and not acknowledged is **requeued automatically**. This is not the same as a consumer that explicitly rejects a message and asks for it to be requeued. Nobody asked here.',
          ],
        },
        redelivered: {
          title: 'Back in line, then to the dragon',
          line: { speaker: 'cashier-2', text: 'You have been here before, have you not?' },
          paragraphs: [
            'RabbitMQ puts a requeued message back in its original position when it can, so `{interrupted}` did not have to start again at the back.',
            'The dragon receives it with `redelivered: true`. That flag is a hint that someone may have seen this message before. It does not say how far they got.',
          ],
        },
        'charged-twice': {
          title: 'Nobody lost, one charged twice',
          line: { speaker: '{interrupted}', text: 'Two coins for one basket?' },
          paragraphs: [
            'All {customers} customers were served, but the ledger holds {totalCharges} charges. The dragon could not know that the goblin had already taken the money.',
            'This is **at-least-once delivery**. The broker prefers to deliver twice rather than never. The remedy belongs in the consumer: make the work **idempotent**, for example by recording each message id together with the charge and skipping ids already seen.',
          ],
        },
      },
    },
  },
  analogy: {
    heading: 'The market, translated',
    introduction: 'Each thing in the scene stands for something in the code.',
    columns: ['In the market', 'In RabbitMQ'],
    rows: [
      ['Customer', 'Message'],
      ['Walking through the gate', 'Publishing to the exchange'],
      ['Speech bubble with dots', 'No publisher confirm received yet'],
      ['Line between the ropes', 'Messages in the queue, ready for delivery'],
      ['Monster at a stall', 'Consumer'],
      ['Ovals on the ground', 'Prefetch: places for unacknowledged messages'],
      ['Coin', 'The work is done, and its side effect is real'],
      ['Leaving the market', 'Acknowledgement sent'],
      ['Dark stall', 'The consumer’s process was killed'],
    ],
    limitsHeading: 'Where the story stops being true',
    limits: [
      'Customers choose a stall. Messages do not: the broker decides where each one goes.',
      'A person is in one place. A message being processed is a copy, and the broker keeps its own until the acknowledgement arrives.',
      'A customer would object to paying twice. A message will not.',
      'An acknowledgement gets no reply. The customer leaves when the consumer sends it, which is not proof that the broker has received it.',
      'The positions in the scene are derived from what our code reported. Only the values marked as observed were measured in the broker.',
    ],
  },
  sections: [
    {
      heading: 'At-least-once is not a default',
      paragraphs: [
        'It is tempting to say that RabbitMQ delivers every message at least once. It does so when several settings work together, and this lab uses all of them:',
      ],
      points: [
        'The producer waits for **publisher confirms**, and would have to publish again if one did not arrive.',
        'Messages are published as **mandatory**. A message that no queue wants is confirmed too, so the confirm alone would hide a routing mistake.',
        'The queue is **durable** and messages are **persistent**, so that they survive a broker restart.',
        'The consumer uses **manual acknowledgements** and sends them after the work.',
      ],
    },
    {
      heading: 'Before you take this to production',
      paragraphs: ['The lab favours code that is easy to read. A real system also needs:'],
      points: [
        'Idempotent consumers, because redelivery is normal and not an error.',
        'A dead-letter exchange and a delivery limit, so that a message that always fails does not come back forever.',
        'Replicated **quorum queues**. The lab has one broker node, and losing it would stop everything.',
        'Reconnection logic, TLS, and a user with only the permissions it needs.',
        'Alerts on unacknowledged messages as well as ready ones.',
      ],
    },
  ],
  lab: {
    heading: 'Run it yourself',
    introduction:
      'You need Docker, Node.js and pnpm. Your timings will differ, and so will who serves whom. What the article claims should hold every time, and the tests check that it does.',
  },
  references: {
    heading: 'Read more in the RabbitMQ documentation',
    links: [
      {
        label: 'Consumer acknowledgements and publisher confirms',
        url: 'https://www.rabbitmq.com/docs/confirms',
      },
      { label: 'Consumer prefetch', url: 'https://www.rabbitmq.com/docs/consumer-prefetch' },
      { label: 'Reliability guide', url: 'https://www.rabbitmq.com/docs/reliability' },
      { label: 'Quorum queues', url: 'https://www.rabbitmq.com/docs/quorum-queues' },
    ],
  },
};
