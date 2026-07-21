# Open Source Release Procedure

The production repository must remain private. Publish from a sanitized working tree with a new Git history.

## Preconditions

- Public health output contains no infrastructure details
- No fixed production users or shared default credentials remain in source
- Public Compose has no private network, host, domain, or service dependency
- README and examples use placeholder infrastructure
- Environment files, data stores, private overrides, screenshots, and logs are ignored
- Every asset has documented redistribution rights
- Tests, Compose validation, CodeQL, and secret scanning pass

## Create A Clean Public Repository

~~~bash
git clone --no-hardlinks /path/to/private-repository worldcupmind-export
cd worldcupmind-export
rm -rf .git
git init
git add .
git commit -m "chore: initialize open source release"
~~~

Review the complete staged tree and run a dedicated secret scanner such as Gitleaks before adding a public remote.

## Do Not Rewrite The Production Repository

A new public repository is preferred over history rewriting and force-pushing the production repository. The private repository can consume tagged public images and keep deployment overlays, domains, users, and secrets private.
