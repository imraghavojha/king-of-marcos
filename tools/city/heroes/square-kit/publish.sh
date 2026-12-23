#!/bin/sh
# Puts finished models into the running city: one compile for all of them.
exec tools/heavy.sh node --no-warnings --experimental-strip-types tools/city/buildings/compile.ts --heroes courthouse,square-nw,square-ne,square-east,square-sw,square-se,square-west
