-- Job instalado
select
  jobid,
  jobname,
  schedule,
  active,
  command
from cron.job
where jobname =
  'janela-daily-push';

-- Últimas execuções
select
  jobid,
  runid,
  status,
  return_message,
  start_time,
  end_time
from cron.job_run_details
where jobid in (
  select
    jobid
  from cron.job
  where jobname =
    'janela-daily-push'
)
order by
  start_time desc
limit 20;

-- Requests HTTP recentes do pg_net
select
  id,
  status_code,
  error_msg,
  created
from net._http_response
order by
  created desc
limit 20;
