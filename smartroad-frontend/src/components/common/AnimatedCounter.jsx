import CountUp from 'react-countup';

export default function AnimatedCounter({
  end,
  duration = 2,
  prefix = '',
  suffix = '',
  decimals = 0,
  style = {},
}) {
  return (
    <span style={style}>
      <CountUp
        end={end}
        duration={duration}
        prefix={prefix}
        suffix={suffix}
        decimals={decimals}
        separator=","
        enableScrollSpy
        scrollSpyOnce
      />
    </span>
  );
}
