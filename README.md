# kiran book center ui

# V0.1.27
- Home page headline: "<shop name>, now at your fingertips." (the shop name comes from the settings; a name saved in capitals is shown as "Kiran Book Center"). The words rise in one by one when the page opens; it plays once, then stays still
- The headline simply appears, without movement, for people who switch on "reduce motion"; screen readers read the full sentence once

# V0.1.26
- UPI and bank payments: the UTR is required; "I've paid" stays off until a valid UTR is typed (12 digits for UPI, 12 to 22 letters and numbers for bank), with a count as you type
- Track order example number is KBC-000001
- Shipping page, damaged or missing items: we replace them (refund only if we can't), with a link to Cancellation & refunds
- Cancellation & refunds page: "Returns and exchanges" (final sale for items received in good condition and as ordered, customer's rights for faulty items kept); damaged, misprinted or wrong books are replaced (48 hours, unboxing video or photos); refunds only for cancelled orders, items we can't supply, or books we can't replace
- Footer: "Designed by Cinderwings" after the copyright line, linking to https://cinderwings.com/ (opens in a new tab)

# V0.1.25
- Opening the site: if the shop server is slow to answer (for example a sleeping database waking up), it shows "Opening the shop…" and keeps trying for about a minute instead of the "short break" page at once

# V0.1.24
- Request page: the progress is one line across the page in the same maroon panel as orders, with the quote total and the Accept quote / No thanks buttons inside it
- Quotes: the MRP is shown plainly, without a line through it, and the "You save" box is removed

# V0.1.23
- Search bar: matching products appear while typing, from the first letter (title, author, publisher, class or ISBN), with photo and price; arrow keys and Enter work
- Delivery: each product shows Free shipping or Delivery charged in the bag and at checkout, which also says which product the charge is for. The charge is added once per order; "free above an amount" is gone
- Author and publisher are shown together, so the same title from two publishers can be told apart
- Quotes show the MRP, the discount and how much the customer saves
- Needs customer API V0.1.16 and database script 12

# V0.1.22
- Receipt: the "Prices include GST" line and the "GST included" note under each item are removed; it now says it is system-generated and needs no signature

# V0.1.21
- New order page: a maroon and gold status panel with a headline for each step, the delivery estimate, the courier details once shipped, and the steps in one horizontal line with icons and times
- Items now sit below the status at full width, with the savings and the total
- Removed from the order page: the Receipt button (it stays in My orders), the delivery and payment box, and the delivery zone note. Cancel order is now a small link below the items
- The public Track an order page uses the same status panel
- Order confirmation has the same maroon and gold look; the "Ask about this order" link is removed

# V0.1.20
- Order confirmation is simpler: thank you, estimated delivery, order number, total, what was ordered and where it goes, with Track order. The progress line and receipt are no longer on it
- Estimated delivery comes from the order day and the delivery days in Settings; also shown on the order page until it is delivered
- New receipt page for each order, opened from My orders or the order page, to print or save as PDF. It becomes the GST tax invoice once the shop has issued it
- Needs customer API V0.1.15

# V0.1.19
- New order confirmation page: dark header with the order number and total, progress line, items with the delivery or pickup address, receipt, and WhatsApp help for that order
- Its wording follows the order: paid online, payment being checked, cash on delivery or pay at the shop
- Needs customer API V0.1.14

# V0.1.18
- Online payment with Razorpay (UPI, cards, net banking) at checkout and on accepted quotes. The confirmation page opens only after the payment is confirmed; otherwise the customer sees "Payment not completed" and can try again
- An unpaid online order shows until when its items are held, with a Pay now button in My orders
- Online payment shows only when it is switched on in admin Settings and the keys are set in the customer API
- Needs customer API V0.1.13

# V0.1.17
- Ordering is now three pages: Checkout → Payment → Confirmation. UPI orders open a payment page with the QR code first; the thank-you page comes after the customer taps "I've paid"
- Cash orders go straight from checkout to the confirmation page
- My orders: an unpaid UPI order has a Pay now button, and shows "The shop is checking your payment" after the customer has paid
- Bank details are shown only once the owner has filled them in
- Needs customer API V0.1.12

# V0.1.16
- UPI QR code on accepted quotes and on orders paid by UPI: made from the shop's UPI ID in Settings, with the amount and the request or order number filled in (new package: qrcode.react)
- Checkout shows only the payment options switched on in Settings, and UPI only once a real UPI ID is saved
- Phones: order and request pages no longer run off the right edge of the screen

# V0.1.14
- Live updates for signed-in customers: every 30 seconds (and on returning to the tab) the site checks for changes to their orders and requests
- When the shop quotes, confirms a payment, ships or marks ready, My orders, Requests, the open order or request page and the quote strip update without a reload; anything being typed stays

# V0.1.13
- Quote strip: the button is now View (eye icon), and a quote stops showing in the strip once the customer opens its request page or closes the strip; a revised quote with a new total shows again

# V0.1.12
- Quotes show Items (before GST), GST and Delivery separately, then the total
- Slim strip under the header when a signed-in customer has a quote ready, or an accepted quote waiting for payment, with a button to the request (hidden on the requests pages and after closing it)

# V0.1.11
- After accepting a quote the customer chooses how to pay: UPI, bank transfer, or pay at the shop (pickup only), with a 4-step progress line (accept, choose payment, pay, shop confirms)
- Only the payment options the shop has set up are offered; the UPI ID, bank details and shop details all come from the shop's settings
- Pay screen with copy buttons, the request number to add as the payment note, an Open a UPI app button on phones, and an optional UTR field
- "I've paid" tells the shop; the page then shows Payment sent, waiting for the shop to confirm. The method can be changed until the shop confirms
- Paid quotes now also appear in My orders, tagged From your quote, with how they were paid; they open the request page
- Requests list shows Choose how to pay, Payment sent or Paid under each quote
- Needs database script 09_request_payment_choice.sql

# V0.1.10
- Fixed: My requests went blank (the list crashed) for customers with a request; each row now shows the first title, or the school and number of titles
- If a page ever runs into a problem, only that page shows a short message with Try again and Go to the home page; the header, menus, bag and footer keep working

# V0.1.9
- Home page rows of products now come from the owner's shelves (admin → Home page → Shelves), in the owner's order
- Each shelf's "See all" opens the shop already filtered to match it; the school kits spotlight stays after the first shelf
- Shelves with nothing to show are skipped, so there is never an empty heading or blank gap

# V0.1.8
- Pickup orders and requests: the last step now reads "Collected from the shop" instead of "Picked up" (order page, tracking, my orders and requests)

# V0.1.7
- Pages update by themselves when the owner saves changes in the admin: checks every 30 seconds, and straight away when the customer returns to the tab
- Home page (hero, rails, kits, visit details), shop list, product page, wishlist, menus, footer and contact page reload quietly, with no page reload or jump
- Hidden tabs don't check; checkout never reloads and the bag is never touched

# V0.1.6
- Home page hero shows the 3 products the owner picks in the admin (Home page), each with the photo the owner chose
- Empty hero slots are filled automatically from featured, exam picks and new arrivals
- Hero looks right with 1, 2 or 3 books (no more grey box when the shop has fewer than 3 products)
- Hero books open their product page when clicked
- Product page: thumbnails to switch between a product's photos when it has more than one

# V0.1.5
- Home page hero covers now come from the real catalogue (featured, exam picks, new arrivals) instead of fixed sample product ids
- Product page: cover shown at a fixed size on a lighter stand
- Product photos fill the cover area with rounded corners
- School orders form: "Add a line" button renamed to "Add a Book"

# V0.1.4
- Sign out now takes the customer to the home page instead of the sign-in page
- Opening an account page without signing in still asks the customer to sign in first

# V0.1.3
- kiran book center ui created
- Home page: search, quick links, shop by category, exam picks, back-to-school kits, new arrivals, schools and colleges, visit the store
- Shop: category menu, search, filters (type, class, board, price, in stock, net price) and sorting

# V0.1.2
- Product page: photos, price with % off or net price, stock, pickup and delivery charges, related items
- Bag and wishlist
- Checkout: cash on delivery or pay later via UPI, free store pickup, delivery charge by pincode

# V0.1.1
- First order creates the customer's account automatically
- Customer account: my orders, order details, cancel, GST invoice, requests, wishlist, profile and password
- Order tracking by order number and mobile number
- Request a book and school/college bulk enquiries with book-list uploads

# V0.1.0
- Contact page with map, store hours and WhatsApp, policies pages
- Ivory and oxblood theme, responsive on phone, tablet and desktop
