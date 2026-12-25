# new sentences and numbers after a change in sets, allow, split or lookup
rm -f d_*.bin; (python3 sud2.py tan_train tan_dev tan_test 2>/dev/null|tail -1) ; python3 sud.py g_tan_dev.json g_tan_test.json 2>/dev/null; node aug.mjs | head -1; node top.mjs | cut -c1-20
for i in 0 1 2 3; do node --max-semi-space-size=64 dump.mjs d_$i.bin $i 4 tan_train:40000 aug:26000 gsd_train extra chat::1 talk::1 novel::1 & done | grep part; wait
. /home/claude/v/bin/activate; for c in "17 m_17" "18 m_18"; do set -- $c; ./train -b $1 -e 6 -r 0.15 -o $2.bin d_*.bin | tail -1; done
python3 pack.py m_17.bin /home/claude/tsumiage/src/split.txt 24
