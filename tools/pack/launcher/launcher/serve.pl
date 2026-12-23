# Serves the game folder to this computer only, and opens the browser. Needs nothing but the Perl that Macs and Linux have.
use strict;
use warnings;
use IO::Socket::INET;

my $port = 47391;
my $url = "http://localhost:$port/";
my %types = (html => 'text/html; charset=utf-8', js => 'text/javascript; charset=utf-8', css => 'text/css; charset=utf-8',
  json => 'application/json', wasm => 'application/wasm', svg => 'image/svg+xml', png => 'image/png', jpg => 'image/jpeg', webp => 'image/webp');

sub show { return if $ENV{NO_BROWSER}; $^O eq 'darwin' ? system('open', $url) : system("xdg-open $url >/dev/null 2>&1 &") }

my $server = IO::Socket::INET->new(LocalAddr => '127.0.0.1', LocalPort => $port, Listen => 64, ReuseAddr => 1, Proto => 'tcp');
if (!$server) { print "The game is already running.\n"; show(); exit }
print "King of Marcos is running at $url\nClose this window to stop.\n";
show();
$SIG{CHLD} = 'IGNORE';
$SIG{PIPE} = 'IGNORE';

while (1) {
  my $client = $server->accept or next;
  my $child = fork;
  if (defined $child && $child == 0) { close $server; answer($client); exit }
  close $client;
}

sub answer {
  my $client = shift;
  binmode $client;
  local $/ = "\r\n";
  my $request = <$client> // return;
  my %header;
  while (defined(my $line = <$client>)) { $line =~ s/\r\n$//; last if $line eq ''; $header{lc $1} = $2 if $line =~ /^([\w-]+):\s*(.*)$/ }
  my ($method, $path) = $request =~ m{^(GET|HEAD) (/[^ ?]*)} or return reply($client, '405 Method Not Allowed');
  # Another site may point its own name at this computer. Only answer to ours.
  return reply($client, '403 Forbidden') unless ($header{host} // '') =~ /^(localhost|127\.0\.0\.1):$port$/;
  $path =~ s/%([0-9a-fA-F]{2})/chr hex $1/ge;
  $path = '/index.html' if $path eq '/';
  return reply($client, '404 Not Found') if $path =~ m{(^|/)\.} || $path =~ /[\0\\]/ || !-f "game$path";
  open(my $file, '<:raw', "game$path") or return reply($client, '404 Not Found');
  my $size = -s $file;
  my ($start, $end, $status, $extra) = (0, $size - 1, '200 OK', '');
  if (($header{range} // '') =~ /^bytes=(\d+)-(\d*)$/) {
    $start = $1;
    $end = $2 if $2 ne '' && $2 < $end;
    return reply($client, '416 Range Not Satisfiable') if $start > $end;
    ($status, $extra) = ('206 Partial Content', "Content-Range: bytes $start-$end/$size\r\n");
  }
  my ($ext) = $path =~ /\.(\w+)$/;
  my $length = $end - $start + 1;
  print $client "HTTP/1.1 $status\r\nContent-Type: " . ($types{$ext // ''} // 'application/octet-stream') . "\r\nContent-Length: $length\r\n$extra"
    . "Accept-Ranges: bytes\r\nCache-Control: no-cache\r\nCross-Origin-Opener-Policy: same-origin\r\nCross-Origin-Embedder-Policy: require-corp\r\n"
    . "X-Content-Type-Options: nosniff\r\nConnection: close\r\n\r\n";
  return if $method eq 'HEAD';
  seek $file, $start, 0;
  while ($length > 0) {
    my $got = read $file, my $data, $length < 262144 ? $length : 262144;
    last unless $got && print $client $data;
    $length -= $got;
  }
}

sub reply { my ($client, $status) = @_; print $client "HTTP/1.1 $status\r\nContent-Length: 0\r\nConnection: close\r\n\r\n" }
