## Running the product

I maintain the SwiftUI app, Supabase and PostgreSQL backend, and App Store releases. After launch I instrumented subscription conversions and in-app behavior to see where people subscribed and what they used.

## Subscriptions

I integrated StoreKit 2 directly. The server verifies transactions and processes repeat App Store notifications without changing a customer's access twice. PostgreSQL enforces who gets paid features.

## Private, offline logging

Authentication and PostgreSQL row-level security keep health logs scoped to each account. Logging works offline. Records sync in the background when the connection returns, with duplicate handling.
