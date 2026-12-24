# Overture Maps places (about 13 GB) and land use (about 19 GB) for one release:  sh 1-download.sh 2026-12-16.0
# Needs about 60 GB of free disk in the folder you run it from. Everything lands in w/.
R=${1:?release}; B=https://overturemaps-us-west-2.s3.amazonaws.com; mkdir -p w/full w/lu
list(){ curl -s "$B/?list-type=2&prefix=release/$R/theme=$1/type=$2/" | grep -o '<Key>[^<]*parquet' | sed 's/<Key>//'; }
list places place | awk '{printf "w/full/%02d.parquet %s\n",NR-1,$0}' > w/files.txt
list base land_use | awk '{printf "w/lu/%02d.parquet %s\n",NR-1,$0}' >> w/files.txt
xargs -a w/files.txt -P 12 -L 1 sh -c 'curl -s -S --retry 5 -o "$0" "'$B'/$1" && echo "$0"'
