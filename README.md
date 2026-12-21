# Boot Bros. Vehicle Immobilization

Standalone South Florida vehicle immobilization company site and property-management platform for Broward County. Drivers can look up a boot, pay Cash & Debit $78.00 or Credit Card $80.34, track a technician, and file appeals. Commercial and residential properties can review benefits, enroll online, and, after sign-in, manage agreements, permits, and boot activity.

The 60-minute Broward technician SLA is disclosed on `/terms`.

## Demo plates

- `BOOT78` / `BB-BOOT78` — pay online. Credit card `4242424242424242` is $80.34. Debit card `4000056655665556` is $78.00. Ending `0002` declines.
- `MIA404` / `BB-MIA404` — dispatch a technician now and pay on-site. Cash and debit are $78.00. Credit card is $80.34 after BIN detection.
- `FTL911` / `BB-FTL911` — already dispatched; use Track Tech to watch the SLA
- `RESIDENT` — active Galleria East Garage permit; issuing a boot for this plate at that lot is refused

## Local development

```bash
npm install
npm run dev
```

`npm run dev` enables the non-production demo seed (`BOOTBROS_DEV_SEED=1`). Demo accounts are created only in that non-production session. The generated local password is written to `.bootbros-dev-password`, or you can set `BOOTBROS_DEV_PASSWORD` before starting the dev server.

Local demo routes and accounts:

- Public site: `/`, `/commercial`, `/residential`, `/properties`, `/enroll`, `/terms`, `/support`
- Operator login: `/login` — `operator@bootbros.local`, `tech@bootbros.local`, `admin@bootbros.local`
- Property login: `/property-login` — `property@bootbros.local`, `leasing@bootbros.local`, `hoa@bootbros.local`
- Property portal: `/property`
- Dispatch console: `/dispatch`
- Driver receipts after online checkout: `/my-account` and `/receipts`

Online card checkout asks the driver to create or sign in to a driver account so the digital receipt is saved. Plate lookup and on-site technician dispatch stay available with only the plate or boot reference. Drivers receive a physical receipt from the technician, and disputes can be filed for 15 days from the boot or payment date.

Fresh production databases do not auto-create administrator or property accounts, and production does not accept demo credentials. Online payments accept only server-issued tokens. Production sandbox approval requires `BOOTBROS_ALLOW_SANDBOX_PAYMENTS=true`, except the published Boot Bros. demo host, which keeps server-issued sandbox checkout available unless that flag is set to `false`. If `SESSION_SECRET` is unset in production, Boot Bros. persists a generated session secret in the database so sessions survive restarts.

## Checks

```bash
npm test
npm run typecheck
npm run lint
npm run build
```
