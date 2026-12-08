#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
mkdir -p scripts/vendor

SCOWL="https://raw.githubusercontent.com/deepin-community/scowl/3eaac49325afdd27b7092c8700708ad47a275218"
FREQ="https://raw.githubusercontent.com/hermitdave/FrequencyWords/525f9b560de45753a5ea01069454e72e9aa541c6"
ENABLE="https://raw.githubusercontent.com/dolph/dictionary/233d25a56b9ac8bef906916ccf091a976995cce0"

for size in 10 20 35; do
  curl --fail --location --retry 3 "$SCOWL/final/english-words.$size.txt" -o "scripts/vendor/english-words.$size.txt"
  curl --fail --location --retry 3 "$SCOWL/final/american-words.$size.txt" -o "scripts/vendor/american-words.$size.txt"
done
curl --fail --location --retry 3 "$SCOWL/Copyright" -o scripts/vendor/SCOWL-COPYRIGHT.txt
curl --fail --location --retry 3 "$SCOWL/README" -o scripts/vendor/SCOWL-README.txt
curl --fail --location --retry 3 "$ENABLE/enable1.txt" -o scripts/vendor/enable1.txt
curl --fail --location --retry 3 "$ENABLE/README.md" -o scripts/vendor/ENABLE-README.md
curl --fail --location --retry 3 "$FREQ/content/2018/en/en_50k.txt" -o scripts/vendor/en_50k.txt
curl --fail --location --retry 3 "$FREQ/LICENSE" -o scripts/vendor/FrequencyWords-LICENSE.txt
curl --fail --location --retry 3 "$FREQ/README.md" -o scripts/vendor/FrequencyWords-README.md

sha256sum -c <<'SUMS'
f19988ecdb0280ab63340e5c5e155a814ab3d0f225ae60f5cb9e000252283b0b  scripts/vendor/english-words.10.txt
618998fff18fb9e143a5bab49e669ec48c023758f0db476d6b64ec06994ba71e  scripts/vendor/english-words.20.txt
f36ace33ff09bd5eda5f3ccbcc9971c1b6a8887fa62f5ad7f93e3c220d871388  scripts/vendor/english-words.35.txt
6ed66394d8b46ed12feac7aad989dfc4620c4f2051316ab774560aae71140994  scripts/vendor/american-words.10.txt
a7ae730cd5f2ee11b584c163bf0750cc7659e336c3a04da1a8a2e9c44b604b9e  scripts/vendor/american-words.20.txt
c999d002cfe31a2c3d9726eee1b87697402bb71cc831a2c63d064403c6a3a7fb  scripts/vendor/american-words.35.txt
3f16130220645692ed49c7134e24a18504c2ca55b3c012f7290e3e77c63b1a89  scripts/vendor/enable1.txt
5351ff405b1126ef555791dd4d9798a48e3e9a501a9fc481a9da957752cfb458  scripts/vendor/en_50k.txt
283326a422e29c510e2ba6805518c418ce3c35ed1fadc3eec83d2da4f6c5a055  scripts/vendor/SCOWL-COPYRIGHT.txt
23243cedb0d5ef29e8a17ca56552f9fd65b11139b1611d1c35e0234dfc53c475  scripts/vendor/SCOWL-README.txt
7966c563c5a420766e2d46ccfb9747bde3c087783aea03f8023e8f9245949a82  scripts/vendor/ENABLE-README.md
a92fcc50e27f7b2d5860ec1c1ce794dc4c892d945bfa4c8c3136cdfd213ee710  scripts/vendor/FrequencyWords-README.md
SUMS

echo "Pinned vocabulary sources downloaded and verified."
