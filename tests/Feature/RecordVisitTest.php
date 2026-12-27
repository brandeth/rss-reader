<?php

beforeEach(function () {
    $this->file = sys_get_temp_dir().'/last-visit-'.uniqid();
    config(['feeds.last_visit_file' => $this->file]);
});

afterEach(function () {
    if (file_exists($this->file)) {
        unlink($this->file);
    }
});

test('a visit is recorded', function () {
    $this->get(route('home'))->assertOk();

    expect($this->file)->toBeFile();
});

test('a health check is not a visit', function () {
    $this->get('/up')->assertOk();

    expect($this->file)->not->toBeFile();
});
