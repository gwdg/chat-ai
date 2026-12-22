Hide package metadata from the persona library.

The persona Quick Import catalog now excludes `package.json`, `package-lock.json`
and `npm-shrinkwrap.json` from both the GitHub tree and local persona/course
directory walks, so repository metadata is no longer listed or imported as a
persona (#317).
