// Anston's legal documents: Privacy Policy, Terms of Service, Refund Policy,
// Copyright & IP Policy and Cookie Policy.
// Written in plain English. The English version is the official one; pages
// in other languages show a short note saying so (see i18n dictionaries).
// When anything here changes, update EFFECTIVE_DATE.

export const EFFECTIVE_DATE = "December 26, 2026";
export const CONTACT_EMAIL = "support@myanston.com";

// Business details shown in the footer and every legal document. Online
// sellers must show their legal name and a street address (for example
// California Business & Professions Code § 17538), and it matches the address
// already public in the copyright agent registration below.
export const BUSINESS = {
  legalName: "Anston LLC",
  entity: "a Texas limited liability company",
  street: "11222 Richmond Ave, Suite 295",
  cityStateZip: "Houston, TX 77082",
  country: "United States",
  email: "support@myanston.com",
  phone: "(832) 377-1893",
};
export const BUSINESS_LINE = `${BUSINESS.legalName}, ${BUSINESS.street}, ${BUSINESS.cityStateZip}, ${BUSINESS.country}. Email: ${BUSINESS.email}. Phone: ${BUSINESS.phone}.`;

export type LegalSection = { heading: string; paragraphs?: string[]; bullets?: string[]; after?: string[] };

// Anston's designated agent for copyright notices, as registered with the
// U.S. Copyright Office (registration DMCA-1089061). If any of this changes,
// update the registration at dmca.copyright.gov too ($6), so they match.
// Renew the registration before December 2029.
export const DMCA_AGENT = {
  name: "Copyright Agent",
  organization: "Anston LLC",
  address: ["11222 Richmond Ave, Suite 295", "Houston, TX 77082", "United States"],
  phone: "(832) 377-1893",
  email: "support@myanston.com",
  registration: "DMCA-1089061",
};
export type LegalDoc = { title: string; intro: string[]; sections: LegalSection[] };

export const privacyPolicy: LegalDoc = {
  title: "Privacy Policy",
  intro: [
    "This Privacy Policy explains what information Anston LLC (\"Anston\", \"we\", \"us\") collects when you use myanston.com and the Anston apps for iPhone and Android (together, the \"Service\"), how we use it, who we share it with, and the choices you have.",
    "Anston is a marketplace where people buy, bid on, rent, sell and book items and services from each other. We are based in Houston, Texas, USA, and the Service is available worldwide.",
  ],
  sections: [
    {
      heading: "1. Information you give us",
      bullets: [
        "Account details: your email address or phone number, your password (stored only in scrambled, hashed form), your username, and confirmation that you are 18 or older. We use your date of birth only to check your age when you sign up; we do not store it.",
        "If you sign in with Google: your name, email address and profile picture from your Google account. We never see your Google password.",
        "Listings: titles, descriptions, photos, prices, condition, category details (for example allergens for food), and the city, region and country you enter.",
        "Gender (optional, service providers only): if you offer services, you can choose to share your gender (female or male) so buyers can filter service providers. It is never required, and you can remove it at any time by editing a service listing. Because buyers can filter by it, it can be inferred from your service listings.",
        "Business pages: if you create a business page, the business's legal name, where it is registered and its registration number, and the documents you upload to prove it. The documents are private: only you and Anston's verification team can see them.",
        "Activity on the marketplace: bids, offers, rental and booking requests (including the dates and notes you send), favorites, and reviews.",
        "Messages you send to other users through Anston.",
        "Reports you send us about listings or users, and anything you write to support@myanston.com.",
        "Copyright and trademark complaints: the name, contact details and statements of the person or company that files one. As the law expects, we may send a copy of a complaint, including the complainant's name and contact details, to the seller whose listing was removed, and to Lumen or similar services that publish takedown notices.",
        "High-volume sellers: if you make 200 or more sales and US $5,000 or more in sales through Anston in 12 months, US law (the INFORM Consumers Act) requires us to collect and verify your name, bank account, tax ID and contact details, and, at US $20,000 or more, to show buyers your name, address and a way to contact you.",
        "Payment details: card payments are handled by Stripe on Stripe's own secure pages. We never see or store your full card number. We keep a record of each order (items, amounts, status, and the shipping address you enter at checkout so the seller can ship it). Sellers who set up payouts give their identity and bank details to Stripe, not to us. We record what each seller is owed, held, and sent.",
        "Shipping labels: if a seller buys a shipping label through Anston, we store the seller's ship-from address and send it, with the buyer's shipping address and the package details, to Shippo and the carrier to create the label.",
        "Phone notifications: if you turn on notifications in the Anston app, we store a notification token for your phone (and whether it is an iPhone or Android phone) so we can send you notifications. Signing out or deleting your account removes it.",
      ],
    },
    {
      heading: "2. Information collected automatically",
      bullets: [
        "Sign-in cookies that keep you logged in, and cookies that remember your language and the location you browse. See our Cookie Policy for the full list.",
        "Your cart and saved listings, which are stored in your own browser, not on our servers.",
        "Basic technical information our hosting providers record to keep the Service running and secure, such as your IP address, browser type and the pages you request.",
      ],
      after: [
        "We do not use analytics, advertising or tracking tools, and we do not sell your personal information or share it for targeted advertising.",
      ],
    },
    {
      heading: "3. How we use your information",
      bullets: [
        "To create and run your account and let you log in.",
        "To show your listings, and your username, to other users.",
        "To make bids, offers, rentals, bookings and messages work between buyers and sellers.",
        "To send account emails or texts, such as verification links and codes and password resets, and emails about activity on your listings and deals (new messages, offers, bids and booking requests). You can turn activity emails off on your account page. If you sign up with a phone number, we text you only verification codes and account security messages; message and data rates may apply, and you can reply STOP to opt out of texts.",
        "To send phone notifications about the same activity, only if you turn them on in the Anston app. You can turn them off at any time in your phone's settings.",
        "To send you news and special offers by email, only if you choose to get them (at sign-up or on your account page). You can turn them off at any time on your account page or with the unsubscribe link in any marketing email.",
        "To keep the marketplace safe: checking ages, reviewing reports, and preventing fraud, spam and prohibited listings.",
        "To answer your questions and improve the Service. Authorized Anston staff can view your account details and activity (such as your email or phone number, listings, orders, offers and bids) to give support, resolve problems and enforce our rules.",
        "To meet legal obligations.",
      ],
      after: [
        "If you are in the European Economic Area or the UK, our legal bases are: performing our contract with you (running your account and the marketplace), our legitimate interests (safety, fraud prevention and improving the Service), your consent where we ask for it, and legal obligations.",
      ],
    },
    {
      heading: "4. What other users can see",
      paragraphs: [
        "Your username, your listings (including photos and the location you entered), and your ratings are public. People you message, and people who bid on, make offers on, or request your listings (or whose listings you deal with), can see your username and the details of that activity. We do not show your email address or phone number to other users.",
      ],
    },
    {
      heading: "5. Who we share information with",
      paragraphs: ["We share information only with service providers that help us run Anston, and only as needed:"],
      bullets: [
        "Supabase: database, sign-in and photo storage (servers in the United States).",
        "Vercel: website hosting.",
        "Google: only if you choose to sign in with Google.",
        "Resend: delivers activity emails (servers in the United States).",
        "Shippo: creates shipping labels and tracking when a seller buys a label through Anston (shippo.com/privacy).",
        "Google Firebase Cloud Messaging and Apple Push Notification service: deliver phone notifications in the Anston app, if you turn them on.",
        "Email and text message providers that deliver verification messages and support email.",
        "Stripe: processes payments and seller payouts, and verifies sellers' identities. Stripe handles that information under its own privacy policy (stripe.com/privacy).",
      ],
      after: [
        "We may also share information if the law requires it, to protect the safety of our users or the public, to investigate fraud or violations of our Terms, or as part of a merger or sale of our business (in which case this policy will continue to protect your information).",
      ],
    },
    {
      heading: "6. International transfers",
      paragraphs: [
        "Anston is based in the United States, and our providers store data in the United States. If you use Anston from another country, your information will be transferred to and processed in the United States. Where the law requires it, we rely on safeguards such as standard contractual clauses offered by our providers.",
      ],
    },
    {
      heading: "7. How long we keep information",
      paragraphs: [
        "We keep your account information while your account is open. Listings you delete are removed from the Service. Messages, bids, offers and transaction records may be kept for as long as needed for safety, disputes, and our legal, tax and accounting obligations. You can delete your account at any time from Account, then Delete account (myanston.com/account/delete). We then delete your profile, photos, listings, messages, favorites and saved addresses. Past orders stay in the other member's history for their records and our tax records, with your name and details removed.",
      ],
    },
    {
      heading: "8. Your choices and rights",
      paragraphs: [
        "You can update or delete your listings at any time from Your listings, and delete your whole account at any time from Account, then Delete account. Depending on where you live (including Texas, California, other US states, the EEA and the UK), you may have the right to:",
      ],
      bullets: [
        "Access the personal information we hold about you and get a copy.",
        "Correct information that is wrong.",
        "Delete your information and your account.",
        "Object to or restrict some uses, or withdraw consent you gave.",
        "Not be treated differently for using these rights.",
      ],
      after: [
        "To use any of these rights, email support@myanston.com from the email linked to your account (or tell us your username). We will answer within the time the law requires, usually 30 to 45 days. If we deny your request, you can appeal by replying to our answer. If you are in the EEA or UK, you can also complain to your local data protection authority.",
      ],
    },
    {
      heading: "9. Security",
      paragraphs: [
        "We use encrypted connections (HTTPS), hashed passwords, and database rules that let each person see and change only what belongs to them. No system is perfectly secure, so please use a strong password and keep it to yourself.",
      ],
    },
    {
      heading: "10. Age requirement",
      paragraphs: [
        "Anston is only for people 18 and older. We do not knowingly collect information from anyone under 18. If you believe someone under 18 has an account, email support@myanston.com and we will remove it.",
      ],
    },
    {
      heading: "11. Changes to this policy",
      paragraphs: [
        "If we change this policy, we will update the date at the top. If the changes are significant, we will tell you on the site or by email before they take effect.",
      ],
    },
    {
      heading: "12. Contact us",
      paragraphs: [BUSINESS_LINE],
    },
  ],
};

export const termsOfService: LegalDoc = {
  title: "Terms of Service",
  intro: [
    "These Terms of Service (the \"Terms\") are an agreement between you and Anston LLC (\"Anston\", \"we\", \"us\"), a Texas limited liability company. They cover your use of myanston.com and the Anston apps for iPhone and Android (together, the \"Service\"). By creating an account or using the Service, you agree to these Terms and to our Privacy Policy. If you do not agree, please do not use Anston.",
  ],
  sections: [
    {
      heading: "1. Who can use Anston",
      bullets: [
        "You must be at least 18 years old and able to make a binding contract.",
        "You must give accurate information and keep your account details up to date.",
        "You may have one personal account. You are responsible for everything that happens under your account, so keep your password safe and tell us right away if you think someone else is using it.",
        "You may not use Anston if we have suspended or banned you, or if the law where you live does not allow it.",
        "Because of U.S. sanctions laws, Anston is not available to people in Cuba, Iran, North Korea, Syria, or the Crimea, Donetsk or Luhansk regions of Ukraine, or to anyone on a U.S. government sanctions list, and you may not use Anston to buy from, sell to or deal with them.",
      ],
    },
    {
      heading: "2. Anston is a marketplace",
      paragraphs: [
        "Anston provides a place for people to list, find and arrange deals with each other. Unless we clearly say otherwise, we are not the buyer, seller, renter, landlord or service provider, and we are not a party to the deals between users. We do not own, inspect, or guarantee the items and services listed, and we do not employ the people who offer services. Users are responsible for their listings, their deals and their conduct.",
        "To be clear: Anston is a technology platform only. Anston is not a motor vehicle dealer, real estate broker or agent, auctioneer, employer, staffing agency, food producer or escrow agent. Anston does not take ownership of any item, vehicle, property or business listed, does not negotiate for anyone, and does not hold titles or deeds. Auctions on Anston are run entirely online by the sellers who create them, with bids placed through the website; Anston does not conduct live-bid auctions. Sellers who need a license to sell (for example, a dealer license for selling vehicles as a business, or a real estate license for selling property for others) are responsible for having it.",
        "Buyers can pay for items through Anston checkout, which is run by Stripe. The payment goes to Anston, which collects it on the seller's behalf and sends the seller their share once they have set up payouts (\"Get paid\"). Until then, the seller's money is held for them. It is not refunded to the buyer just because payouts are not set up yet, and we will remind the seller by email. Sellers' money is sent no sooner than 7 days after the purchase, and not while a refund request is open. For deals arranged in person, buyers and sellers arrange payment and handover between themselves: please meet in safe, public places, inspect items before paying, and never send money to someone you don't trust.",
        "Payment processing services for sellers on Anston are provided by Stripe and are subject to the Stripe Connected Account Agreement, which includes the Stripe Terms of Service (together, the \"Stripe Services Agreement\"). By setting up payouts, you agree to be bound by the Stripe Services Agreement, as Stripe may change it from time to time. As a condition of Anston enabling payment processing through Stripe, you agree to give Anston accurate and complete information about you and your business, and you authorize Anston to share it and transaction information related to your use of the payment processing services provided by Stripe.",
        "Sales tax: for sales paid through Anston checkout, Anston acts as the marketplace provider (also called marketplace facilitator) and collects and pays the sales tax the law requires on those sales, including in Texas. Anston certifies to its sellers that it collects and remits sales and use tax on their sales made through Anston checkout, so sellers do not collect it again on those sales. Sales tax is added at checkout based on the buyer's address and is not part of the seller's payout. Sellers remain responsible for taxes on their income, for any tax permits their own state requires (Texas sellers may still need a Texas sales tax permit and must report marketplace sales on their returns), and for taxes on deals arranged outside Anston checkout.",
        "Sellers are responsible for honoring their refund policy and for any taxes on their income. Because Anston collects payments, refunds and card disputes are handled through Anston. Buyers can request a refund on the order page within 7 days of paying; after that, refund requests are not accepted (refunds required by law still apply). The seller, or Anston, approves or declines each request, and an approved refund returns the buyer's full payment. If a buyer is refunded or wins a dispute on a sale, Anston may recover the seller's share from money held for the seller or from their future payouts.",
      ],
    },
    {
      heading: "3. Listing rules",
      paragraphs: ["When you list something, you promise that:"],
      bullets: [
        "You have the right to sell, rent or offer it, and it is described honestly, with your own photos or photos you are allowed to use.",
        "Branded items are genuine. If your listing names a brand, you confirm the item is authentic, and you will show proof (such as a receipt, certificate or serial number) if we ask. Don't describe an item as \"replica\", \"inspired by\", \"dupe\" or similar, and don't use a brand's name or logo just to get attention.",
        "The price and terms you set are real, and you will honor them.",
        "It follows the law where you and the buyer are, and these Terms.",
        "For services that need a license (for example drivers or childcare), you hold every license, permit and insurance the law requires where you work.",
        "Vehicles: the details you give (year, make, model, mileage, title status and VIN) are true, and the title is in your name or you can pay off any lien at the sale. When you sell, you give the buyer everything the law requires to transfer ownership (in Texas, the signed title with the odometer reading and a signed Application for Texas Title, Form 130-U).",
        "Homes and apartments: you own the property or are allowed to sell or rent it, your listing follows fair housing laws (it describes the property, not who may live there, and states no preference based on race, color, religion, sex, disability, familial status or national origin), and you give buyers the disclosures the law requires, such as the Texas seller's disclosure notice.",
        "Businesses for sale: you own the business or are allowed to sell it, and the revenue, cash flow and other figures you give are true to the best of your knowledge.",
        "For homemade food, you follow your state's food laws (in Texas, the cottage food rules, including labeling, the items allowed and the yearly sales limit). Homemade food is local only on Anston: it can't be shipped, and it must be picked up by the buyer or delivered in person by you (or your employee or household member) within your state. Homemade food is not inspected by Anston or, in many places, by any health department. Buyers eat it at their own risk, and sellers are fully responsible for its safety, ingredients and allergen information.",
      ],
    },
    {
      heading: "4. Items and services not allowed",
      paragraphs: ["You may not list, buy or arrange any of the following on Anston:"],
      bullets: [
        "Firearms, ammunition, explosives, fireworks and weapon parts.",
        "Illegal drugs, drug paraphernalia, and prescription medicines.",
        "Alcohol and tobacco or vaping products.",
        "Stolen goods, counterfeits, and anything that infringes someone else's trademark, copyright or other rights.",
        "Adult services or sexual content, and anything involving the exploitation of people.",
        "Live animals (except where we later allow it) and endangered species products.",
        "Recalled, hazardous or unsafe products.",
        "Personal information, accounts, government IDs, or documents.",
        "Gambling, financial schemes, and anything designed to deceive.",
        "Anything else that is illegal where you or the buyer are.",
      ],
      after: ["We may update this list. We may remove any listing or account that we believe breaks these rules, without notice."],
    },
    {
      heading: "5. Buying, bidding, offers, rentals and bookings",
      bullets: [
        "Bids are binding. If you win an auction, you agree to buy at your winning bid. Sellers agree to sell to the winning bidder.",
        "Offers: when a seller accepts your offer, you have both agreed to the deal at that price.",
        "Refunds: every listing shows whether the seller accepts refunds and for how long, or that all sales are final. Sellers must honor the refund policy shown on their listing, and buyers should read it before buying, bidding or booking. Refunds required by law apply either way. Our Refund Policy (myanston.com/refunds) explains how refund requests work.",
        "Rentals and bookings: a request becomes an agreement when the seller confirms it. Renters must return items on time and in the same condition, apart from normal wear. Sellers may ask for the security deposit shown on the listing. Any cancellation, damage or late-return terms are between renter and owner and should be agreed in messages before confirming.",
        "Vehicles, homes and businesses for sale are not paid through Anston. Buyers contact the seller, and the sale is arranged and completed directly between them (for example at the county tax office, a title company, or with an attorney or escrow service). Anston is not a party to these sales, does not hold the money, and does not check titles, deeds, inspections or financial records. Rentals of vehicles and homes booked through Anston follow the rental terms above.",
        "If a deal falls through, work it out with the other user first. You can report a user or listing to us, and we may step in to keep the marketplace safe, but we are not required to resolve disputes between users.",
      ],
    },
    {
      heading: "6. Fees",
      paragraphs: [
        "Listing on Anston is free, and Anston charges sellers no selling fee. Vehicles, homes and businesses sold directly between users carry no Anston fee. When a sale is paid through Anston checkout, the seller receives the item price plus any shipping they charged, minus the card processing fee on their share (in the US, currently 2.9% + 30¢ per card payment, set by Stripe), minus any boost fee they chose, and minus the cost of any shipping label they buy through Anston (labels are provided by Shippo and the carriers, at the price shown before buying). If we add fees in the future, we will show them clearly before you list or buy, and they will not apply to deals completed before the change.",
        "Prices shown to buyers for items bought through Anston checkout include Anston's service fee, which is based on the seller's price: 7% for items under 50.00, 5% from 50.00 to 500.00, and 3% above 500.00 (in the listing's currency). The price you see is the price you pay for the item; shipping (if any) and any taxes are shown before you pay. Sellers set and receive their own price, and the fee goes to Anston.",
        "Boosting is optional. If you boost a listing, it is shown higher in Featured Listings and marked \"Sponsored\", and you agree to pay Anston the percentage you chose of the item's final price (not including shipping or tax) if it sells or is booked through Anston checkout. The boost fee is taken from your payout. Boosting changes where a listing is shown, not whether it sells, and we may limit or remove boosts on listings that break these Terms.",
      ],
    },
    {
      heading: "7. Your content",
      paragraphs: [
        "You keep ownership of the listings, photos, messages and reviews you post (\"your content\"). By posting it, you give Anston a worldwide, non-exclusive, royalty-free license to host, store, display, reproduce, translate, and adapt it as needed to run and promote the Service. This license ends when you delete your content, except for copies kept for legal reasons or already shared by other users.",
        "Reviews must be honest and about a real purchase or booking. Only the buyer of an order can review its seller, once per order. We may remove reviews that are fake, abusive, off-topic, or that share someone's personal information.",
        "You are responsible for your content. Don't post anything false, misleading, hateful, harassing, or that breaks someone else's rights or the law.",
        "Verified business badges: a \"Verified\" badge means Anston's team checked that the business's name and registration details match the documents it gave us when it applied. It does not mean Anston endorses, recommends, licenses or guarantees the business, its listings, its work or its prices, and it does not replace your own judgment.",
      ],
    },
    {
      heading: "8. How to behave",
      paragraphs: ["You agree not to:"],
      bullets: [
        "Harass, threaten, scam or discriminate against other users.",
        "Send spam or unwanted messages, or use messages to sell outside of a listing.",
        "Manipulate prices or bids, for example by bidding on your own listings or through other accounts.",
        "Try to get around our safety rules, access other people's accounts or data, or interfere with how the Service works.",
        "Copy or scrape the Service, or use it to build a competing product, without our permission.",
      ],
    },
    {
      heading: "9. Reports, counterfeits, suspensions and closing your account",
      paragraphs: [
        "You can report listings and users from the listing page or by emailing support@myanston.com. We may remove content, limit features, or suspend or close accounts that break these Terms or put others at risk. You may delete your account at any time from Account, then Delete account (myanston.com/account/delete), or by emailing us. Sections of these Terms that by their nature should continue (such as Your content, Disclaimers, Limitation of liability, Indemnity and Disputes) continue after your account is closed.",
        "Counterfeits and intellectual property: copyright and trademark owners can ask us to remove listings that infringe their rights, as explained in our Copyright & IP Policy (myanston.com/copyright). We check listings that name brands that are often copied, and we may hold a listing until we confirm it, ask you for proof that an item is genuine, and remove it if you can't provide it. If we remove a listing for being counterfeit or for infringing someone's rights, your account gets a strike. Three strikes in 12 months, or one serious case (for example, selling counterfeits in bulk), and we close your account. Money from a sale of a counterfeit item may be refunded to the buyer.",
        "High-volume sellers: if you make 200 or more sales and US $5,000 or more in sales through Anston in any 12 months, you agree to give us, within 10 days of our request, your bank account details, tax ID, a working email and phone number, and (for businesses) a government-issued business ID, to confirm them every year, and to keep them up to date. If you sell US $20,000 or more in a year, we will show buyers your name, physical address and contact details as the law requires. We may suspend your selling until you provide this information.",
      ],
    },
    {
      heading: "10. Disclaimers",
      paragraphs: [
        "Anston is provided \"as is\" and \"as available\". To the fullest extent the law allows, we make no promises or warranties of any kind, express or implied, including about the accuracy of listings, the quality, safety or legality of items and services, the ability of users to pay or deliver, or that the Service will always be available or error-free. You use the Service and deal with other users at your own risk.",
      ],
    },
    {
      heading: "11. Limitation of liability",
      paragraphs: [
        "To the fullest extent the law allows, Anston and its owners, employees and partners will not be liable for any indirect, incidental, special, consequential or punitive damages, or for lost profits, data or goodwill, arising from your use of the Service or any deal with another user. Our total liability for any claim relating to the Service is limited to the greater of the fees you paid us in the 12 months before the claim, or US $100. Some places do not allow these limits, so they may not fully apply to you.",
      ],
    },
    {
      heading: "12. Indemnity",
      paragraphs: [
        "You agree to defend and compensate Anston if a claim is brought against us because of your content, your listings or deals, your breaking of these Terms, or your breaking of the law or someone else's rights.",
      ],
    },
    {
      heading: "13. Disputes and governing law",
      paragraphs: [
        "These Terms are governed by the laws of the State of Texas, USA, without regard to conflict-of-law rules. Before filing a claim against Anston, please email support@myanston.com so we can try to resolve it informally within 30 days. Any claim that is not resolved will be brought only in the state or federal courts located in Harris County, Texas, and you and Anston agree to those courts' jurisdiction. Either of us may instead bring an individual claim in small claims court. If you live in a country whose laws give you the right to bring claims in your local courts, nothing in these Terms takes that right away.",
      ],
    },
    {
      heading: "14. Changes to these Terms",
      paragraphs: [
        "We may update these Terms as Anston grows. We will change the date at the top and, for significant changes, tell you on the site or by email before they take effect. If you keep using Anston after the changes take effect, you accept the new Terms.",
      ],
    },
    {
      heading: "15. Other terms",
      paragraphs: [
        "If any part of these Terms can't be enforced, the rest stays in effect. If we don't enforce a part right away, we can still enforce it later. You may not transfer your rights under these Terms without our permission; we may transfer ours as part of a merger or sale of our business. These Terms and our Privacy Policy are the whole agreement between you and Anston about the Service.",
      ],
    },
    {
      heading: "16. Contact us",
      paragraphs: [BUSINESS_LINE],
    },
  ],
};

export const ipPolicy: LegalDoc = {
  title: "Copyright & IP Policy",
  intro: [
    "Anston LLC (\"Anston\") respects the rights of creators and brand owners and expects everyone on Anston to do the same. Counterfeit goods, and listings that use someone else's copyrighted photos, text or designs or their trademarks without permission, are not allowed. This policy explains how rights owners can report them and what happens next.",
  ],
  sections: [
    {
      heading: "1. What is not allowed",
      bullets: [
        "Counterfeits: items that copy a brand's name, logo or design and are not made by that brand, including items described as \"replica\", \"1:1\", \"AAA quality\", \"mirror quality\", \"inspired by\" or \"dupe\".",
        "Copyright infringement: photos, descriptions, videos, artwork, software, or other content copied from someone else without permission, and bootleg or pirated media.",
        "Trademark misuse: using a brand name or logo in a way that could make buyers think the item is made by or connected to that brand when it is not.",
      ],
      after: [
        "Before a listing goes live, Anston automatically checks for words that describe fakes and for brands that are often copied. Sellers must confirm that branded items are genuine, and listings of luxury brands at unusually low prices are held until our team reviews them.",
      ],
    },
    {
      heading: "2. Report a copyright or trademark problem",
      paragraphs: [
        "If you own a copyright or trademark (or are authorized to act for the owner) and believe a listing on Anston infringes it, use our online form at myanston.com/report-ip. It's the fastest way, and you don't need an Anston account. You can also send a written notice to our designated agent (section 4). Your notice must include:",
      ],
      bullets: [
        "Your physical or electronic signature.",
        "A description of the copyrighted work or trademark you believe is being infringed.",
        "The link to each Anston listing you want removed (for example myanston.com/listing/…).",
        "Your name, address, phone number and email address.",
        "A statement that you believe in good faith that the use is not authorized by the owner, its agent, or the law.",
        "A statement that the information in your notice is accurate and, under penalty of perjury, that you are the owner or authorized to act for the owner.",
      ],
      after: [
        "Anyone can also report a listing they think is fake with the \"Report this listing\" button on the listing page.",
        "Please be careful: under 17 U.S.C. § 512(f), a person who knowingly misrepresents that material is infringing can be liable for damages.",
      ],
    },
    {
      heading: "3. What happens after a report",
      bullets: [
        "We review every notice promptly and remove or disable access to listings that infringe.",
        "We tell the seller that their listing was removed and why, and may send them a copy of the notice (including the rights owner's name and contact details).",
        "The seller's account gets a strike. Three strikes in 12 months, or one serious case, closes the account (our repeat infringer policy).",
        "Buyers of counterfeit items sold through Anston checkout may be refunded.",
      ],
    },
    {
      heading: "4. Designated agent for copyright notices",
      paragraphs: [
        "Anston's designated agent to receive notices of claimed copyright infringement, registered with the U.S. Copyright Office (registration DMCA-1089061), is:",
      ],
      bullets: [
        "Copyright Agent, Anston LLC",
        "11222 Richmond Ave, Suite 295, Houston, TX 77082, United States",
        "Phone: (832) 377-1893",
        "Email: support@myanston.com (please put \"Copyright notice\" in the subject)",
      ],
      after: ["This contact is only for copyright and trademark notices. For other questions, email support@myanston.com."],
    },
    {
      heading: "5. Counter-notice (if your listing was removed by mistake)",
      paragraphs: [
        "If your listing was removed because of a copyright notice and you believe it was a mistake or that you have the right to use the material, you can send a counter-notice to our designated agent. It must include:",
      ],
      bullets: [
        "Your physical or electronic signature.",
        "The listing that was removed and where it appeared before it was removed.",
        "A statement, under penalty of perjury, that you believe in good faith that the listing was removed as a result of mistake or misidentification.",
        "Your name, address and phone number, and a statement that you consent to the jurisdiction of the federal district court for your address (or, if you are outside the United States, any judicial district in which Anston may be found), and that you will accept service of process from the person who sent the original notice or their agent.",
      ],
      after: [
        "We will send your counter-notice to the person who filed the original notice. If they don't tell us within 10 business days that they have filed a court action to stop the infringement, we may restore your listing within 10 to 14 business days after we received your counter-notice. For trademark and counterfeit removals, reply to our email with proof that the item is genuine (such as a receipt or certificate of authenticity) and we will review it.",
      ],
    },
    {
      heading: "6. Contact",
      paragraphs: [BUSINESS_LINE],
    },
  ],
};

export const cookiePolicy: LegalDoc = {
  title: "Cookie Policy",
  intro: [
    "Cookies are small files a website stores in your browser. Anston uses only the few cookies needed for the site to work, or to remember a choice you made. We do not use analytics, advertising or tracking cookies, and no other company places cookies through Anston.",
  ],
  sections: [
    {
      heading: "Cookies we use",
      bullets: [
        "NEXT_LOCALE: remembers the language you chose. Kept for one year.",
        "anston_location: remembers the location you chose to browse (country, and optionally state and city). Only set if you pick a location; kept for one year.",
        "Sign-in cookies (names starting with sb-): keep you logged in securely. Removed when you log out or the session expires.",
      ],
    },
    {
      heading: "Storage in your browser",
      paragraphs: [
        "Your cart (anston-cart) and saved listings (anston-favorites) are stored in your browser's local storage, so they stay on your device and are not sent to us until you act on them.",
        "In the Anston app only: anston.pushToken remembers this phone's notification token so it can be removed when you sign out, and anston.pushPromptDismissed remembers if you chose \"Not now\" when asked about notifications (we ask again after two weeks).",
        "On the website, a small offline helper (a service worker) saves copies of the site's own files, such as styles, scripts and icons, so pages load faster and an \"offline\" page can show without internet. It never saves your account details, messages or orders.",
      ],
    },
    {
      heading: "Why we don't show a cookie banner",
      paragraphs: [
        "Privacy laws such as the EU and UK rules on cookies require consent for cookies that are not needed for the service you asked for, such as analytics and advertising cookies. Anston uses only sign-in cookies, which the site needs to work, and preference cookies that are saved only when you choose a language or location. These don't need consent, so we don't show a cookie banner. If we ever add analytics or advertising cookies, we will ask for your consent first and update this policy.",
      ],
    },
    {
      heading: "Your choices",
      paragraphs: [
        "You can delete or block cookies in your browser settings. If you block sign-in cookies, you won't be able to log in. For more about how we handle information, see our Privacy Policy, or email support@myanston.com.",
      ],
    },
  ],
};

// Matches how refunds work in the code: public.request_refund (7 days from
// paying, before the seller is paid), approveRefund (full payment back to the
// card through Stripe), and the refund choice on each listing.
export const refundPolicy: LegalDoc = {
  title: "Refund Policy",
  intro: [
    "This Refund Policy explains how refunds work on Anston. Anston is a marketplace: items and services are sold by other members, and each seller sets their own refund policy, shown on their listing. Anston collects payments made through Anston checkout, so refund requests for those purchases go through Anston. This policy is part of our Terms of Service.",
  ],
  sections: [
    {
      heading: "1. Check the seller's refund policy first",
      paragraphs: [
        "Every listing shows either \"Refunds accepted within\" a number of days (1, 3 or 7), or \"No refunds, all sales final\". Please read it before you buy, bid or book. Sellers must honor the refund policy shown on their listing.",
      ],
    },
    {
      heading: "2. Purchases paid through Anston checkout",
      bullets: [
        "How to ask: open the order in Account, then Orders, and choose Request a refund. Pick a reason (the item didn't arrive, it isn't as described, you changed your mind, or other) and tell the seller what happened.",
        "When: within 7 days of paying, and before the seller has been paid for the order. After that, the order page no longer accepts refund requests.",
        "Who decides: the seller reviews the request. Anston can also review it and approve or decline it, for example when an item didn't arrive, isn't as described, or is counterfeit. While a request is open, the seller's money for that order stays on hold.",
        "\"No refunds\" listings: you can still send a request if something went wrong, but the seller doesn't have to accept a change of mind.",
        "What you get back: an approved refund returns your full payment for the order, including the item price, shipping, Anston's service fee and any tax, to the card you paid with. Your bank usually shows it within 5 to 10 business days.",
        "If your request is declined, you can message the seller to work it out, or email support@myanston.com.",
      ],
    },
    {
      heading: "3. Rentals and bookings",
      paragraphs: [
        "Rentals and bookings paid through Anston checkout follow the same refund request steps. Cancellation, damage and late-return terms are agreed between the renter and the owner in messages before the request is confirmed, as our Terms explain.",
      ],
    },
    {
      heading: "4. Homemade food",
      paragraphs: [
        "Homemade food is local only and perishable. If an order was never handed over, or wasn't what the listing described, request a refund within 7 days of paying as above.",
      ],
    },
    {
      heading: "5. Deals arranged outside Anston checkout",
      paragraphs: [
        "Vehicles, homes and businesses for sale, and any deal paid in person or outside Anston checkout, are completed directly between the buyer and seller. Anston does not hold that money and cannot refund it. Please inspect before you pay, and use a title company, attorney or escrow service for large purchases.",
      ],
    },
    {
      heading: "6. Card disputes",
      paragraphs: [
        "Please ask for a refund on the order page before disputing a charge with your bank, since that is usually faster. If a buyer is refunded or wins a card dispute, Anston may recover the seller's share from money held for the seller or from their future payouts.",
      ],
    },
    {
      heading: "7. Your legal rights",
      paragraphs: [
        "Nothing in this policy limits any refund or other right that the law where you live gives you.",
      ],
    },
    {
      heading: "8. Contact us",
      paragraphs: [BUSINESS_LINE],
    },
  ],
};
