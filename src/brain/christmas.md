---
title: Christmas menu
description: Christmas 2026 sale: what's on the menu, the package, how to order, cutoff, delivery, pickup and payment for Christmas orders.
use: [chatbot, docs]
keywords: [christmas, xmas, holiday, festive, season, sale, package, bundle, hamper, gift, rum cake, black cake, cake, pastelle, pastel, sorrel, grapefruit, chow, pepper sauce, surprise, treat, december, cutoff, last day, litre, liter, dozen]
---

<!--
Knowledge base for the Christmas landing page chatbot.
Prices, the package contents and the 23 December cutoff come from CHRISTMAS in src/lib/site-facts.ts.
Lines marked "TO CONFIRM" are not confirmed by Cathy yet: the bot must not state a detail it does not have.
When Cathy confirms one, replace the TO CONFIRM line with the real answer and redeploy.
-->

# How Christmas orders work
- Christmas items are ordered through this chat or with Cathy on WhatsApp, not the regular salad basket.
- To take an order in chat, collect: which items and how many, juice flavour, chow chow or pepper sauce for the package, pickup or delivery, preferred date, and any allergies.
- Once the customer has chosen their items, repeat the order back with the total from the Christmas menu facts, then ask for their name and WhatsApp number in the box above the chat so Cathy can confirm. Add [CONTACT] at the end of that reply.
- Cathy's team confirms every Christmas order, the delivery fee and payment on WhatsApp. Nothing is final until Cathy confirms.
- Orders close on the Christmas cutoff date in the facts. After that, say orders are closed and offer to pass a message to Cathy in case she can still help.

# The Christmas Package
- The package is the best value: it bundles a 9" black rum cake, 15 pastelles, a 2 L juice, chow chow or pepper sauce, and a surprise treat, for less than buying them one by one.
- The surprise treat is a surprise: don't guess what it is.

# Items
- Black rum cake comes in 9" and 12".
- Pastelles are sold by the dozen. The package has 15.
- Juices come in 2 L bottles: sorrel, orange or grapefruit.
- Chow chow is sold on its own or as a package choice. Pepper sauce is only listed as a package choice.

# Not confirmed yet (TO CONFIRM)
If asked about any of these, say: "I am unable to answer [their question] at the moment, let me put you on to Cathy." and end with [HANDOFF].
- Christmas delivery and pickup dates, and whether the usual delivery fees apply.
- Payment for Christmas orders (deposit, bank transfer, cash) and any payment deadline.
- Pastelle fillings (beef, chicken, vegetarian), whether they come frozen, and how long they keep.
- Rum cake: how many it serves, how long it keeps, and whether it contains alcohol after baking.
- Juice sweetness (sugar) and ingredients.
- Chow chow or pepper sauce price on its own, heat level, size.
- Gift wrapping, gift messages, or sending an order to someone else.
- Whether a customer can swap items in the package.
- Limits on quantity, and whether the regular salad menu runs over the holidays.
