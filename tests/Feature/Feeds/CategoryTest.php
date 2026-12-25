<?php

use App\Models\Category;
use App\Models\Subscription;
use App\Models\User;

test('a new category is added at the end', function () {
    $user = User::factory()->create();
    Category::factory()->for($user)->create(['position' => 4]);

    $this->actingAs($user)->post(route('categories.store'), ['name' => '  Design ']);

    expect($user->categories()->where('name', 'Design')->sole()->position)->toBe(5);
});

test('category names must be present, short and unique for the user', function (string $name, string $message) {
    $user = User::factory()->create();
    Category::factory()->for($user)->create(['name' => 'Taken']);
    Category::factory()->create(['name' => 'Used by someone else']);

    $this->actingAs($user)->post(route('categories.store'), ['name' => $name])->assertSessionHasErrors(['name' => $message]);

    expect($user->categories()->count())->toBe(1);
})->with([
    'empty' => ['', 'Enter a name for the category.'],
    'taken' => ['Taken', 'You already have a category with this name.'],
    'too long' => [str_repeat('a', 51), 'The name field must not be greater than 50 characters.'],
]);

test('users can share category names', function () {
    Category::factory()->create(['name' => 'Design']);
    $user = User::factory()->create();

    $this->actingAs($user)->post(route('categories.store'), ['name' => 'Design'])->assertSessionHasNoErrors();

    expect($user->categories()->count())->toBe(1);
});

test('a category can be renamed or keep its name', function () {
    $category = Category::factory()->create(['name' => 'Old']);
    $this->actingAs($category->user);

    $this->patch(route('categories.update', $category), ['name' => 'Old'])->assertSessionHasNoErrors();
    $this->patch(route('categories.update', $category), ['name' => 'New'])->assertSessionHasNoErrors();

    expect($category->refresh()->name)->toBe('New');
});

test('deleting a category keeps its feeds', function () {
    $category = Category::factory()->create();
    $subscription = Subscription::factory()->for($category->user)->for($category)->create();

    $this->actingAs($category->user)->delete(route('categories.destroy', $category))->assertRedirect(route('subscriptions.index'));

    $this->assertModelMissing($category);
    expect($subscription->refresh()->category_id)->toBeNull();
});

test('categories of other users return 404', function () {
    $category = Category::factory()->create(['name' => 'Private']);
    $this->actingAs(User::factory()->create());

    $this->patch(route('categories.update', $category), ['name' => 'Changed'])->assertNotFound();
    $this->delete(route('categories.destroy', $category))->assertNotFound();

    expect($category->refresh()->name)->toBe('Private');
});

test('categories can be reordered', function () {
    $user = User::factory()->create();
    [$first, $second] = Category::factory()->count(2)->for($user)->sequence(['position' => 0], ['position' => 1])->create();

    $this->actingAs($user)->put(route('category-order.update'), ['categories' => [$second->id, $first->id]]);

    expect($user->categories()->orderBy('position')->pluck('id')->all())->toBe([$second->id, $first->id]);
});

test('categories of other users cannot be reordered', function () {
    $category = Category::factory()->create(['position' => 7]);

    $this->actingAs(User::factory()->create())
        ->put(route('category-order.update'), ['categories' => [$category->id]])
        ->assertSessionHasErrors('categories.0');

    expect($category->refresh()->position)->toBe(7);
});
