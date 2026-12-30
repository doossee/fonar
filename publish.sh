#!/bin/sh
# Builds the game and puts it on its page, https://doossee.github.io/fonar/. The page shows the branch `gh-pages`,
# which holds nothing but the last build. It can take ten minutes until everybody gets the new version.
set -e
cd "$(dirname "$0")"
if [ -n "$(git status --porcelain)" ]; then
  echo 'Commit the changes first: only a version that is in the repository is published.' >&2
  exit 1
fi
home=$(git remote get-url origin)
version=$(git rev-parse --short HEAD)
npm test
npm run build
# A branch goes to the host first, which refuses one that is behind. An earlier version that is put back is a checkout
# without a branch, and the host has it already.
if [ -n "$(git branch --show-current)" ] || [ -z "$(git branch --remotes --contains HEAD)" ]; then
  git push origin HEAD
fi
cd dist
rm -rf .git
git init --quiet --initial-branch=gh-pages
git add --all
git commit --quiet --message "Publish $version"
git push --force "$home" gh-pages
