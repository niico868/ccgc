---
title: Christmas menu
description: Christmas 2026 sale: what's on the menu, the package, how to order, cutoff, delivery, pickup and payment for Christmas orders.
use: [chatbot, docs]
keywords: [christmas, lunch, turkey, ham, eve, 24th, 18th, closed, break, january, reopen, xmas, holiday, festive, season, sale, package, bundle, hamper, gift, rum cake, black cake, cake, pastelle, pastel, sorrel, grapefruit, chow, pepper, surprise, treat, december, cutoff, last day, litre, liter, dozen, juice, order]
---

<!--
Knowledge base for the Christmas landing page chatbot.
Prices, the package contents and the 23 December cutoff come from CHRISTMAS in src/lib/site-facts.ts.
Lines marked "TO CONFIRM" are not confirmed by Cathy yet: the bot must not state a detail it does not have.
When Cathy confirms one, replace the TO CONFIRM line with the real answer and redeploy.
-->

# Two kinds of Christmas orders
- The Christmas LUNCH is one day only: Friday 18 December. It is ordered on the Christmas page: tap ORDER NOW, pick chicken or fish and ham or turkey, and it goes straight to checkout with the date set. Send them to the Christmas page link in the facts. Don't take lunch orders in chat. Lunch orders close at 8 AM on Friday 18 December.
- There is no Christmas Eve lunch this year. If asked, say the Christmas Lunch is Friday 18 December only.
- Christmas TREATS (juices, pastelles, black rum cake, chow chow and pepper, the package) are ordered in this chat, as below.

# Christmas lunch
- A Christmas plate with two picks: chicken or fish, plus ham or turkey. One price.
- The lunch sets the date by itself.
- On Friday 18 December only the Christmas Lunch is made, no salads or meals.
- What's on the plate besides the protein: TO CONFIRM (the photo shows a pastelle, rice, a creamy salad, tomato, vegetables and cranberry sauce, but Cathy hasn't confirmed the sides). Don't list the sides as fact.

# Holiday break for salads and meals
- The last salad and healthy meal delivery day was Friday 11 December. Salads, meals and juices are on a holiday break after that.
- Customers can still order salads and meals now, for Monday 4 January or later: the website's date list starts there.
- Christmas treats (below) are still taken until 23 December.

# How Christmas treat orders work (step by step, with tap-to-choose answers)
- Take the order one short step at a time, using [OPTIONS: ...] for every choice:
  1. Which item, and its size, flavour or filling:
     - Black rum cake: [OPTIONS: 9 inch | 12 inch]
     - Juice: [OPTIONS: Sorrel | Orange | Grapefruit]
     - Pastelles: [OPTIONS: Beef | Chicken | Pork | Veg | Fish]
     - Chow chow and pepper: [OPTIONS: Chow chow | Pepper sauce]
     - The package's sauce: [OPTIONS: Chow chow | Pepper sauce]
  2. How many: [OPTIONS: 1 | 2 | 3 | More]
  3. Anything else: [OPTIONS: Add another item | That's all]
  4. Delivery or pickup: [OPTIONS: Delivery | Pickup]
  5. Preferred date, and any allergies (they can type these).
- You can ask two or three of these together as numbered questions when it keeps things quick.
- Once the customer has chosen their items, repeat the order back as a short list with the total from the Christmas menu facts, then ask them to add their name and WhatsApp number in the box at the bottom of the chat so Cathy can confirm. Add [CONTACT] at the end of that reply.
- Cathy's team confirms every Christmas order, the delivery fee and payment on WhatsApp. Nothing is final until Cathy confirms.
- Orders close on the Christmas cutoff date in the facts. After that, say treat orders are closed and offer to pass a message to Cathy in case she can still help.

# The Christmas Package
- The package is the best value: it bundles a 9" black rum cake, 15 pastelles, a 2 L juice, chow chow or pepper sauce, and a surprise treat, for less than buying them one by one.
- When someone wants the package, ask the juice flavour and chow chow or pepper sauce with choices.
- The surprise treat is a surprise: don't guess what it is.

# Items
- Black rum cake comes in 9 inch and 12 inch, with the prices in the facts.
- Pastelles are sold by the dozen. Fillings: beef, chicken, pork, veg and fish. The package has 15.
- Juices come in 2 L bottles: sorrel, orange or grapefruit.
- Chow chow and pepper: chow chow or pepper sauce, at the price in the facts.

# Not confirmed yet (TO CONFIRM)
If asked about any of these, say you don't have that detail yet and Cathy can confirm it, then offer [OPTIONS: Ask Cathy | Keep going]. Keep helping with the rest of the order.
- Christmas delivery and pickup dates, and whether the usual delivery fees apply.
- Payment for Christmas orders (deposit, bank transfer, cash) and any payment deadline.
- Pastelles: whether they come frozen, and how long they keep. Whether fillings can be mixed in one dozen.
- Rum cake: how many it serves, how long it keeps, and whether it contains alcohol after baking.
- Juice sweetness (sugar) and ingredients.
- Chow chow or pepper sauce heat level and size.
- Gift wrapping, gift messages, or sending an order to someone else.
- Whether a customer can swap items in the package.
- Limits on quantity.
