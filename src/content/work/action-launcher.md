---
title: Action Launcher inside the Salesforce Service Console
menuTitle: Action Launcher
line: A reusable component that suggests next actions to service reps in live conversations.
meta: Salesforce
order: 3
facts:
  role: UX designer
  team: Me and one product manager
  when: Dec 2021 to Feb 2025
  status: Live
hero:
  image: ./images/action-launcher-hero.png
  alt: "A fictional Service Console record. The Action Launcher panel has a search box, an Autofill with Einstein button and suggested actions Explain Bill, Change Plan and Activate SIM, beside account, case and knowledge cards."
  caption: The Action Launcher panel in the Service Console, suggesting actions for a customer's billing question.
  arrowX: 31.5
  arrowY: 56.4
demo:
  url: https://kittokino.github.io/action-launcher-demo/
  title: Action Launcher, interactive demo
  note: A demonstration I built to explain the idea. The customer and the data are fictional, and it mimics the shipped product. It follows the older SLDS guidelines, though not strictly. It is hosted on GitHub and is best on a laptop or desktop.
---

## Who and what is it for

The [Action Launcher](https://help.salesforce.com/s/articleView?id=ind.the_action_launcher_component.htm&type=5) is a component of Industries Service Excellence, a team whose solutions any of the Industries Clouds can adopt. It lets **customer service representatives (CSRs)** search for and launch quick actions, OmniScripts and flows. Besides CSRs, the tool is also used by **relationship managers (RMs)** and, where it is integrated with a self-service portal, by the end customer as well.

The Action Launcher is typically shipped as part of the Service Console, though an admin can drop the component onto any other page using the [Lightning App Builder](https://help.salesforce.com/s/articleView?id=release-notes.rn_lab.htm&release=264&type=5). The out-of-the-box experience has no pinned buttons, which an admin must configure. Today, with AI in the mix, it listens to a chat or a call and suggests the right actions in real time.

It was first introduced as part of Financial Services Cloud and then rolled out to 9 other Salesforce Industries Clouds. In October 2026, **Action Launcher handled 516K searches**.


## The hunt for the right action

Each iteration of the Action Launcher has been engineered to reduce the time it takes to discover the right action to take.

It began as a **search field**. When I joined in Q4 of 2021, my first task was to polish its typeahead with the engineers, who were wrestling with two kinds of query, SOQL and SOSL. Technicalities aside, I wanted it clean and simple, with no switches for the user to flip.

Then a new PM joined, and together we added **pinned actions**. Every service centre has a few typical requests that come up again and again, so we gave CSRs buttons for them, set up by the admin, who knows the team best. We stopped at ten, because any more defeats the purpose, and added an overflow menu to make room for localisation. People liked it straight away.

Next, the PM suggested **categories**, as a picklist. I disagreed. Picking from a dropdown eats into a CSR's time, and it might be the wrong pick. I wanted the experience to stay the same, so I proposed **filters** inside the typeahead, borrowing the row of scrollable genres on the YouTube desktop site. SLDS had no such pattern, so I enlisted fellow designers to add it to the library, and after some negotiation, Engineering built it.

<figure class="figure">

![The top of YouTube's desktop site: a row of category chips, All, Music, News, Podcasts, Mixes, Sound Recording and Reproduction and Computer Hardware, with an arrow at the right to scroll for more.](./images/action-launcher-youtube-header.png)

<figcaption>The row of category filters across the top of YouTube's desktop site, the pattern I borrowed.</figcaption>

</figure>

<figure class="figure">

![The Action Launcher search box with Network typed in. The dropdown shows category filters All, Billing, Plans, Devices and Network, then matching actions.](./images/action-launcher-typeahead-filters.png)

<figcaption>My version of the idea: the category filters sit inside the typeahead dropdown, under the search field, and not across the top of the page as on YouTube.</figcaption>

</figure>

## How Einstein AI helps

In 2024, with Einstein in place and Copilot just launched, the PM and I ran a vision exercise: what if AI could suggest the right action? We decided to have it listen to a conversation, a chat or a call (transcribed first), and suggest actions in real time.

Powered by Einstein AI, the Action Launcher extracts the intents from what it has heard, or read, and uses them to search the repository of available actions. When it finds matches, it drops a hint to the CSR: a tiny red dot on the **Autofill with Einstein** button. Only when the CSR clicks that button does Einstein AI replace the pinned buttons on the screen. It keeps listening in the background, and may show the red dot again as it discovers newer intents and actions.

The CSR stays in control. Nothing changes on screen until they click, and the suggestions can be switched off altogether. A CSR can also ignore the Einstein suggestions and type a keyword to run a manual search. The typeahead then shows the usual matching results, and also results based on the meaning of the keyword: 'Order', for example, can also mean 'Buy', 'Purchase' or 'Shop'.

Four principles guided the design:

- Just in time: help appears when it is needed.
- Embedded in context: it lives inside the conversation, not in a separate tool.
- Show the grounds: a suggestion comes with the information behind it.
- Keep a history: what was suggested and what was done stays on record.

## What might be next

The next idea I explored brings Einstein's suggestions into the conversation itself, so they appear right where the chat is happening. For a call, they would sit next to the transcript, just without a box to reply in.

I mocked up the stages. Einstein first waits for the customer's response. Then it analyses. When it has something, it nudges the CSR with a suggestion they can accept or decline. In this example, the suggestion is to create a case for the billing issue. An Einstein Log tab next to the chat keeps count of the suggestions.

<figure class="figure">

![Three states of an Einstein nudge in a live chat: waiting for the customer's response, analysing, then suggesting Create a case: June '24 Billing Issue, with Decline and Accept buttons.](./images/action-launcher-einstein-nudge-v2.png)

<figcaption>Einstein's nudge inside the conversation: waiting, analysing, then suggesting.</figcaption>

</figure>

## My role

I worked on it as the UX designer, with one product manager, from December 2021 to February 2025. It lasted the longest of my projects because we kept iterating on it over the years. It sat inside the Service Excellence project, and it was the one project I stayed hands-on with while I led a team as Director.
