---
title: Embedded AI inside Salesforce record pages
menuTitle: Embedded AI Panel
line: One-click AI prompts on a record page, now live in Sales, Service and Marketing Cloud.
meta: Salesforce
order: 2
facts:
  role: Design lead
  team: Me as lead, one junior designer, two product managers
  when: Q4 2025 to Jan 2026
  status: Live
hero:
  image: ./images/embedded-ai-hero.png
  alt: A Salesforce-style Account page for a fictional company, Acme, Inc. In the right column, an AI Summary panel invites the user to start with a prompt and offers Personalized Upsell Email, Pre-Call Briefing and More.
  caption: The AI Summary panel on an account page inside the Sales console.
  arrowX: 77.6
  arrowY: 57
callout: Account executives kept asking an AI the same few questions. We put those questions one click away.
demo:
  url: https://kittokino.github.io/embedded-ai-slds2/
  title: Embedded AI with SLDS 2, interactive demo
  note: I built this interactive demo with Claude's help. The customer and the data are fictional, and it mimics the shipped product. It uses SLDS 2 patterns that are publicly available on GitHub. It is hosted on GitHub and is best viewed on a laptop or desktop.
---

## The problem

The Salesforce record page already had [Einstein Relationship Insights (ERI)](https://help.salesforce.com/s/articleView?id=ind.intro_eri.htm&type=5). Over time, its's usage declined, mostly because it told account executives what they already knew. [Agentforce](https://help.salesforce.com/s/articleView?id=release-notes.rn_mktg_agentforce.htm&release=264&type=5) offered far more flexibility for asking questions and seeking clarifications, but every question meant starting a new conversation. We wanted a widget that people would open, find useful and return to.

The idea came from an observation inside the team, not a formal study: account executives ask an AI assistant the same things again and again. I had the same habit. With ChatGPT, I kept pasting the same background, who the user is and what the situation is, from a Notepad file before every question. SKILLS.md can carry that context today, but it takes work to set up; a canned prompt is far easier. Those **repeated questions could be packaged as ready-made prompts and placed on the page**, one click away.

## Key decisions

<div class="decisions">
<div><h3>Prompts on the page</h3><p>One click, so nobody has to think of how to ask.</p></div>
<div><h3>A step in between</h3><p>A prompt can open a short form first, for specifics.</p></div>
<div><h3>Several prompts, not just one</h3><p>Several prompts meant more nuanced options. We held them to the "seven, plus or minus two" that people can comfortably remember.</p></div>
<div><h3>People can change the list</h3><p>Users and admins can edit, add and remove prompts to fit the person, the deal stage or company rules.</p></div>
<div><h3>Carry on in Agentforce</h3><p>The output can move into Agentforce for a longer conversation, so no one is stuck with the first answer.</p></div>
<div><h3>A result you can work with</h3><p>Regenerate it, rate it, edit it without starting all over again, or switch to a different prompt.</p></div>
<div><h3>The empty state</h3><p>We had the space, so the empty state carries a caution before you proceed. It gets the user's attention straight away, instead of staying hidden under an info icon.</p></div>
<div><h3>No usage history</h3><p>We left this out of the first release. Solving it well was more than we could take on then, and a later version could revisit it.</p></div>
</div>

In the demo you can choose a prompt, fill the form, read the result with its sources, edit the pinned prompts, and hand the draft to the Agentforce panel. The panel is only one side of the design. Admins set up the full list of prompts and the few that appear at first. This is the screen where each person then makes the panel their own.

<figure class="figure figure-medium">

![The Prompt Templates dialog: Available and Selected lists with arrows to move and reorder prompts, a link to add a custom prompt, and a details panel for the chosen prompt, above Cancel and Save buttons.](./images/embedded-ai-prompt-templates.png)

<figcaption>Each person can pick which prompts appear in the panel, set their order, and edit the ones they want.</figcaption>

</figure>

## My part

My job was to keep the widget true to its purpose. ERI was an old workflow being reimagined, so people who knew it had to feel at home straight away, and then find the features they had probably wished for. So the PMs and I went through each request together: why it mattered, whether it would still matter in a year, and where it ranked. The PMs helped validate and stack-rank the requests, and I played devil's advocate on any feature creep. The junior designer produced most of the UI. I mocked up key states and alternatives to set the direction, then reviewed the mocks as they came in, so we could ship a graded experience that encourages people to explore the widget as they use it.

## Two arguments I held

### 1. Why a panel on the page, not inside Agentforce

We deliberated as to why we needed a new panel at all, and why the prompts could not live inside Agentforce. I had three reasons for the panel.

- **An extra step.** Agentforce stays collapsed as you move between record pages, so using it costs an extra click.
- **A derailed thought.** People open Agentforce for all sorts of reasons, and prompts shown there might pull them away from what they came to ask. Others felt that relevant prompts inside Agentforce could help kick-start a conversation, which is a fair point. The two work together: the panel covers the questions people ask again and again, and Agentforce stays open for everything else.
- **Memory.** What sits on the page is remembered more easily than what hides behind a button at the top right, which also covers part of the record when it opens.

### 2. Why it hands off to Agentforce

One answer from the AI won't always be enough. Sometimes a person will want to ask a follow-up question. Without that second step, the panel would end up just as limited as ERI did. Agentforce can already handle a full conversation, so why shouldn't the panel hand one over to it? It was a long debate. The PM lead wanted to hold off on the hand-off, since it would take a lot more effort to build. I put my foot down: without it, customers would give us brickbats. In the end the PMs agreed to build it, and engineering took one more release to build and test it properly.

## When the AI fails

We designed for two kinds of failure, and the second is the more dangerous.

**No answer.** The AI fails to produce anything. That breaks trust, and there is little to do beyond apologising and asking the person to reload the page or try again later.

<div class="beside">
<div class="beside-text">

**A wrong answer.** This can damage the product's reputation. The way to handle it is twofold.

First, an opening caution on the panel says that AI can make mistakes. It stays available behind the info icon once the person has started using the feature.

Second, a feedback mechanism captures dissatisfaction. Each result has a thumbs up and a thumbs down. A thumbs down asks the user to say why the answer fell short, so the team can learn from it.

</div>
<figure class="beside-fig figure figure-narrow">

![The AI Summary panel with a generated Personalized Upsell Email. The thumbs down is selected and a Help us improve box invites the user to add a comment, with Cancel and Save buttons.](./images/embedded-ai-feedback.png)

<figcaption>A thumbs down asks the user why the answer fell short.</figcaption>

</figure>
</div>

## Outcome

The widget is live in Sales, Service and Marketing Cloud. The first release had the prompts, and the hand-off to Agentforce followed a release later. I have no usage data since launch, so I make no claim about how well it met the goal of higher adoption.

What I am proudest of is getting the PMs to agree that we must build the hand-off, because it gives people the right experience and is likely to raise the adoption of Agentforce itself. Also, we designers took part in shaping the features as equals, not as people asked to build something.
