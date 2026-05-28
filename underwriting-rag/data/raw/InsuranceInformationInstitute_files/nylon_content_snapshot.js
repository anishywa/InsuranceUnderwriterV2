jQuery(document).ready(function($) { 
	$("ul.action-links li").each(function() {
		if ($("a[href$='clone']")) {
			$(this).css({
				"list-style": "none",
				"margin-left": 0,
				"padding-left": 0
			}).parents("ul.action-links").css({
				"list-style": "none",
				"margin-left": 0,
				"padding-left": 0
			});
			$("a[href$='clone']", this).text("").addClass("snapshot");
		};
	});
}); 