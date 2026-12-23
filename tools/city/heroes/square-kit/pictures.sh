#!/bin/sh
# Bakes what is named, refreshes the private square, then takes a list of pictures. Meant for the background.
# pictures.sh "<slugs to bake>" shots.json "extra query"
k=tools/city/heroes/square-kit
[ -n "$1" ] && sh $k/run.sh bake $1
sh $k/run.sh fixture && sh $k/shoot.sh "$2" "$3"; echo DONE
