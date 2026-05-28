(function ($) {
	// Store our function as a property of Drupal.behaviors.
	Drupal.behaviors.nylon_site_search = {
		attach: function (context, settings) {
			// move items_per_page selection down next to the pager;
			//$("div.form-item-items-per-page").insertBefore($("div.view-site-search ul.pager")); 
			
			$("div.form-item-items-per-page").appendTo($("div.pager-header:first")); 
			$("div.item-list").appendTo($("div.pager-header:first")); 
			
			
			$("div.pager-header:first").appendTo($("form:last"));
			
			$("a.showForm").each(function() {
				$(this).css({ "cursor": "pointer" });
			});
		}
	}
}(jQuery));