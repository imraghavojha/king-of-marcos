#!/bin/bash
# send.sh <name> <command...>   from the private clone, answer in /tmp/glad-tools/out/<name>.txt
mkdir -p /tmp/glad-tools/out; cd /tmp/glad-git; name=$1; shift
SEND_FILES='content src tests tools' SEND_WAIT=${WAIT:-9} SEND_POLL=6 tools/cloud/send.sh "$@" > /tmp/glad-tools/out/$name.txt 2>&1; echo "code $?" >> /tmp/glad-tools/out/$name.txt
