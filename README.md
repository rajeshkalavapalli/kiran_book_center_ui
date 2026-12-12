# kiran book center ui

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
