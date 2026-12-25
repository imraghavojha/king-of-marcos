cd /tmp/gladiator-film; for k in 1 2 3; do GPU_TURN_MINUTES=20 node tests/missions/gladiator-moment-film.mjs refs/shots/gladiator/moment22 climbs 66 > /tmp/glad-tools/m22.log 2>&1; grep -q "Gave up waiting" /tmp/glad-tools/m22.log || break; done; tail -5 /tmp/glad-tools/m22.log | cut -c1-600
echo "FILM ENDED $(date) $(ls /tmp/gladiator-film/refs/shots/gladiator/moment22 | wc -l) files"
