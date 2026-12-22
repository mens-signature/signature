# Men's Signature — Supabase ও নিরাপদ অ্যাডমিন পরিকল্পনা

## বাস্তবায়ন

বর্তমান Vite/React storefront-কে Supabase Postgres ও Auth-এর সঙ্গে যুক্ত করা হবে। হোস্টিং কাঠামো static থাকবে; catalogue, stock, orders এবং admin identity Supabase-এ থাকবে। browser-এ কেবল Supabase project URL ও publishable key থাকবে। Supabase secret/service-role key কখনো client bundle, repository বা কথোপকথনে রাখা হবে না।

`supabase/migrations/`-এ পুনরায় চালানো যায় এমন SQL migration থাকবে। এতে categories, products, orders ও order-item snapshot টেবিল, sample catalogue, grants এবং RLS policy থাকবে। signed-out ক্রেতারা সক্রিয় পণ্য ও category পড়তে পারবেন; order পড়া বা সরাসরি লেখা পারবেন না। অ্যাডমিন তালিকা private schema-র `admin_users`-এ থাকবে; authenticated user-এর UID ছাড়া অন্য কোনো public profile metadata-কে role হিসেবে বিশ্বাস করা হবে না।

COD checkout একটি Postgres function-এ হবে। ফাংশন customer input যাচাই করবে, product price ও shipping server-side হিসাব করবে, row lock নিয়ে variant stock পরীক্ষা করবে, stock কমাবে এবং order ও item snapshot একই transaction-এ লিখবে। আলাদা admin-only function order status যাচাই ও update করবে এবং order বাতিলে একবারই stock ফেরত দেবে। টেবিলের RLS ও SQL grants উভয়ই সীমিত থাকবে।

React store Supabase থেকে product/category পড়বে। cart কেবল ক্রেতার browser-এ থাকবে। Admin route-এ email/password Supabase Auth login হবে; role verification database function-এ হবে। signup UI থাকবে না। Admin CRUD ও order list RLS-সুরক্ষিত থাকবে। Supabase সেটিং না থাকলে Preview-তে নমুনা পণ্য দেখানো যেতে পারে, কিন্তু checkout এবং dashboard mutation চালু হবে না।

বাংলা operator guide-এ Supabase project তৈরি, SQL migration চালানো, প্রথম admin যুক্ত করা, protected project settings দেওয়া, sample catalogue বদলানো, পণ্য/স্টক/category/order পরিচালনা, পরীক্ষা এবং প্রকাশের ধাপ থাকবে। Supabase config ও schema চালু না হওয়া পর্যন্ত public launch করা হবে না।

## নকশা

বিদ্যমান ডিপ বটল-গ্রিন ও গোল্ডেন storefront নকশা এবং বাংলা কপি বজায় থাকবে। Admin-এ নিরাপত্তা অবস্থা ও Supabase সংযোগের ত্রুটি স্পষ্টভাবে দেখা যাবে। গ্রাহক-দৃশ্যমান Admin লিংক যোগ করা হবে না; `/admin` সরাসরি route থাকবে, কিন্তু login ও database role ছাড়া প্রবেশাধিকার থাকবে না।

## ফাইল ও মডিউল

- `src/App.tsx`: storefront browsing, cart ও COD checkout UI; async checkout-এর loading ও ফলাফল দেখাবে।
- `src/Admin.tsx`: Supabase Auth login, role-gated dashboard, catalogue ও order controls।
- `src/store.tsx`: public catalogue, admin orders, CRUD, checkout RPC এবং order-status RPC পরিচালনা।
- `src/supabase.ts`: public browser client ও configuration availability।
- `src/types.ts`, `src/data.ts`: domain types এবং Preview/sample catalogue।
- `supabase/migrations/*.sql`: database tables, RLS/grants, admin roles, transactional RPC ও sample catalogue।
- `supabase/tests/*.sql`: RLS ও function allow/deny behavior যাচাই।
- `docs/store-management-bn.md`: বাংলা setup, পরিচালনা, পরীক্ষা ও প্রকাশ নির্দেশিকা।
- `TODO.md`: delivered outcome ও অসমাপ্ত setup/live-launch outcome-এর অবস্থা।

## নির্ভরতা ও সীমা

`@supabase/supabase-js` যোগ হবে। Supabase Free plan বর্তমানে 500 MB database, 50,000 monthly active users ও 5 GB egress দেয়; এক সপ্তাহ নিষ্ক্রিয় project pause হতে পারে। Free plan backup বা uptime guarantee দেয় না, তাই নিয়মিত database export দরকার। Supabase API key browser-এ দৃশ্যমান হওয়াই স্বাভাবিক; table grants, RLS, role checks ও RPC authorization-ই access control. Project credentials user secure input card-এ দেবে।

## গ্রহণযোগ্যতার শর্ত

- পণ্য, category ও stock সকল গ্রাহকের একই Supabase database-এ থাকবে। Admin ছাড়া কেউ এগুলো পরিবর্তন করতে পারবে না।
- Checkout-এ client থেকে আসা price বিশ্বাস করা হবে না; stock reservation ও order creation atomic হবে।
- Public client order/customer details পড়তে পারবে না। Admin ছাড়া order status বা stock-changing cancellation চালাতে পারবে না।
- প্রথম admin নির্ধারণে Auth user UID-কে private admin allowlist-এ যোগ করতে হবে।
- Demo passcode ও browser-local order persistence মুছে যাবে। Supabase কনফিগার না থাকলে checkout/admin writes বন্ধ থাকবে।
- Supabase project, migration, credentials ও বাস্তব storefront test সম্পন্ন না হওয়া পর্যন্ত live publication করা হবে না।
