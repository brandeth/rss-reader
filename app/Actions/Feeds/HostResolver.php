<?php

namespace App\Actions\Feeds;

class HostResolver
{
    /**
     * Look up the IP addresses of a host name.
     *
     * @return list<string>
     */
    public function resolve(string $host): array
    {
        $addresses = @gethostbynamel($host) ?: [];

        if ($addresses === []) {
            $addresses = array_column(@dns_get_record($host, DNS_AAAA) ?: [], 'ipv6');
        }

        return $addresses;
    }
}
