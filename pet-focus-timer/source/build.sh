#!/bin/sh
# npm i three esbuild, then: sh build.sh <output file>
npx esbuild pet3d.src.js --bundle --minify --format=iife --legal-comments=inline --outfile="$1"
