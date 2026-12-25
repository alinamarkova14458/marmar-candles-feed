// read-only: overdue cron events and marmar_emails_tick
const ssh=require('../ssh');
const cmd=`cd ~/public_html && wp cron event list --fields=hook,next_run_gmt,recurrence --format=csv 2>/dev/null > ~/tmp/cronlist.csv; now=$(date -u +%s); echo "now $(date -u '+%F %T') UTC"; echo "total $(($(wc -l < ~/tmp/cronlist.csv)-1))"; tail -n +2 ~/tmp/cronlist.csv | while IFS=, read h t r; do s=$(date -u -d "$t" +%s 2>/dev/null); [ -n "$s" ] && [ $((now-s)) -gt 1800 ] && echo "OVERDUE>30m $h $t"; done; echo "--- emails tick"; grep -i marmar_emails ~/tmp/cronlist.csv; echo "disable_wp_cron: $(grep -c DISABLE_WP_CRON wp-config.php)"; true`;
(async()=>{for(let i=0;i<3;i++){try{console.log(await ssh(cmd,120000));return}catch(e){console.log('retry',e.message)}}})();
