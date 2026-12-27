<?php

namespace App\Exceptions;

use Illuminate\Contracts\Debug\ShouldntReport;
use RuntimeException;

/**
 * A list of feeds that cannot be imported. The message can be shown to the reader.
 */
class OpmlException extends RuntimeException implements ShouldntReport {}
