(function ($) {

/**********************************************************
	Global JS (non-menu)

	Responsive:
	- Reset Viewport META at page load + window resizing;

	Event:
	- called by Home, Calendar;
	- dynamically calculates summary length, add toogles;
		Summary state: summary + read more;
		Full state: full detail + read less;
			- click to collapse and scroll back to current event title;

	Modal:
	- Called by Sign-in from top navigation;
	- image magnify;

	Additional (non-global, attach to use case ONLY):
	- Home column height adjustment - Home;
	- Article slider - article detail;
	- widget column height adjustment - widget;

	WYSIWYG content cleanup:
	- adjContentTables(): add scrolling;
	- adjContentImages(): add magnify;

	Jump Links:
	- factor in top nav banner height;
	- scroll above the anchored section;
**********************************************************/
init();
$(window).resize(function() {
	init();
});

function init() {
	OS = getOS();
	//alert(navigator.userAgent + "\n\n" + getOS() + "\n\n" + parseInt(getOS()) );
	//alert(JSON.stringify(getOS()));

	// Check mobile, update viewport META
	if ($(window).width() <= 667) {
		// Phone devices:
		$("meta[name='viewport']").attr("content", "width=device-width, initial-scale=1, minimum-scale=1.0 ");
	} else if ($(window).width() <= 768) {
		if (OS["mobile"] && OS["agent"] == "iOS" && parseInt(OS["version"]) < 8 ) {  // iOS < 8
			$("meta[name='viewport']").attr("content", "width=1440, maximum-scale=1.0, user-scalable=1");
		} else {
			$("meta[name='viewport']").attr("content", "width=device-width, initial-scale=1, minimum-scale=1.0, user-scalable=1");
		}
	} else {
		$("meta[name='viewport']").attr("content", "width=1440, initial-scale=auto");
	}
}
/***********************************************************
	Detect mobile OS, version, orientation
************************************************************/
function getOS() {
 	var ua = navigator.userAgent;
  	var uaindex;
	var userOSver = 0;
	var isMobile = 1;

	portrait = window.matchMedia("(orientation: portrait)").matches;
	landscape = window.matchMedia("(orientation: landscape)").matches;

	// determine OS
	if ( ua.match(/iPad/i) || ua.match(/iPod/i) || ua.match(/iPhone/i) )  {
		userOS = 'iOS';
		uaindex = ua.indexOf( 'OS ' );
	} else if ( ua.match(/Android/i) ) {
		userOS = 'Android';
		uaindex = ua.indexOf( 'Android ' );
	} else {
		userOS = '';
		isMobile = 0;
	}

	// determine version
	if ( userOS === 'iOS'  &&  uaindex > -1 ) {
		userOSver = ua.substr( uaindex + 3, 3 ).replace( '_', '.' );
	} else if ( userOS === 'Android'  &&  uaindex > -1 ) {
		userOSver = ua.substr( uaindex + 8, 3 );
	}

	obj = {
		'mobile': isMobile,
		'agent': userOS,
		'version': userOSver,
		'orientation': (portrait) ? "portrait" : "landscape"
	};

	return obj;
}


// Events after document loaded
$(document).ready(function() {
	// Tabbed content
	$("div.main-tabs-nav").each(function() {
		var $wrapper = $(this).parent("div");
		$("a", this).click(function() {
			isTab = $(this).attr("tab");

			if (isTab) {
				if ($(this).hasClass("active")) {
					// DO NOTHING
				} else {
					$(".active", $wrapper).removeClass("active");
					$(this).addClass("active");
					$("div[tab='" + $(this).attr("tab") + "']", $wrapper).addClass("active");
				}
				return false;
			}
		});
	});
	// END OF TABS TOGGLE;

	// iframe datawrapper credit & link removal
	/*$("iframe[id^=iframe-field-iframe-url]").load(function() {
		$(this).contents().find('span.separator-before-get-the-data').hide();
		$(this).contents().find('span.get-the-data-block').hide();
		$(this).contents().find('span.separator-before-attribution').hide();
		$(this).contents().find('span.attribution-block').hide();
	});*/

	// Sidebar filters - section landing, videos
	//$("select.sort").selectmenu();

	$("ul.jump-links li").each(function() {
		$(this).click(function() {
			if ($(this).is("[filter]")) {
				/********************************************
					content filter:
					- video library
					- Aajx in Drupal??
				 ********************************************/
				var cur = $(this).attr("filter");
				$("ul.jump-links li").removeClass("active");
				if ($("div[filter='" + cur + "']").length == 0) {
					$("div[filter]").show();
					$("ul.jump-links li:eq(0)").addClass("active");
				} else {
					$("div[filter]").hide();
					$("div[filter='" + cur + "']").show();
					$(this).addClass("active");
				}
			} else {
				/********************************************
					Regular anchor links:
					factor in the top nav height;
				 ********************************************/
				var href = $("a", this).attr("href");
				$("html,body").animate(
					{ scrollTop: $(href).offset().top - 70 },
					700,
					function () {
			        	window.location.hash = href;
						$("html,body").clearQueue();
					}
				);
				return false;
			}
		})
	});

	// WYSISYG content cleanup & override:
	adjContentTables();
	adjContentImages();

	// Video - add wrapper for responsive display
	$("div.container iframe").each(function() {
		if ($(this).parents("div.embedded-video").length == 0) {
			$(this).wrap("<div class=\"embedded-video\"></div>");
		}
	});

});


/***********************************************************
	WYSIWYG content cleanup: article detail
	- scrollable tables;
	- image magnify;
************************************************************/
// Clean up WYSIWYG tables:
function adjContentTables() {
	// target only WYSIWYG embedded tables
	tables = $("div[class^='wrapper'] div.grid-962 table, div[class^='wrapper'] div.nine-column table");

	tables.each(function() {
		var $table = $(this);
		if ($(this).parents("table").length == 0
			&& $(this).parents("table-wrapper").length == 0) {
			$(this).wrap('<div class="table-wrapper"></div>');
		}
	});
}

// Add magify feature to WYSIWYG images:
function adjContentImages() {
	images = $(".grid-962.seven-column-962 p img, .grid-962 div.field-item img");

	images.each(function() {
		var $img = $(this);
		var $maginfy = $('<a class="magnify" title="Click to view larger image"></a>');
		$(this).wrap('<div class="img-wrapper"></div>');
		//$(this).after('<a class="magnify" title="Click to view larger image"></a>');
		$(this).after($maginfy);

		// Add fullsize image modal viewer:
		popImage($maginfy, $img.attr("src"));
	});
}
function popImage(obj, path) {
	obj.on("click", function() {
		$("div#dialogImg")
			.html('<img src="' + path + '" />')
			.dialog({
				autoOpen: false,
				modal: true,
				maxWidth: "100%",
				minWidth: "auto",
				width: "auto",
				height: "auto",
				show: { duration: 700 },
				hide: { duration: 700 },
				resizable: false,
				position: { my: "center", at: "center", of: window } ,
				fluid: true
			}).dialog( "open" );

		return false;
    });
}
/***********************************************************
	END OF WYSIWYG CONTENT CLEANUP
************************************************************/

/***********************************************************
	Event
	- Detail toggle;
	- Home, Calendar;
************************************************************/
function initEvents() {
    var showChar = 120;  // How many characters are shown by default
    var ellipsestext = "...";
    var moretext = '<span class="more">... <a href="#" class="link more">Read More</a></span>';
    var lesstext = '<a href="#" class="link less">Read Less</a>';

	$("dl.event").each(function() {
		$(lesstext).appendTo($("dd:last p:last", this));
		$("dd:last p:gt(0)", this).addClass("more-content");
		$("dd:last p:first", this).each(function() {
	        var content = $(this).html();
	        if (content.length > showChar) {
	            var c = content.substr(0, showChar);
	            var h = content.substr(showChar, content.length - showChar);
	           	var html = c + moretext + '<span class="more-content">' + h + '</span>';
				$(this).html(html);
			};
		});

	})
	$("dl.event").each(function() {
		var cur = $(this);
		adj = 40;
		timelap = "8000";
		$("a.more", this).click(function() {
			$("span.more", cur).hide();
			$("a.less", cur).show();
			$(".more-content", cur).fadeIn(500);
			$("html,body").animate({scrollTop: cur.offset().top - adj }, timelap);
			return false;
		});
		$("a.less", this).click(function() {
			$(".more-content", cur).hide();
			$("a.less", cur).hide();
			$("span.more", cur).show();
			$("html,body").animate({scrollTop: cur.offset().top - adj }, timelap);
			return false;
		});
	});
}
/***********************************************************
	END OF EVENT DETAIL TOGGLE;
************************************************************/


/***********************************************************
	Dialog modal:
	- Sign-in from top nav;
************************************************************/
$(window).resize(function() {
	fluidDialog();
});
$(document).on("dialogopen", ".ui-dialog", function (event, ui) {
    fluidDialog();
});
function fluidDialog() {
    var $visible = $(".ui-dialog:visible");

    // each open dialog
    $visible.each(function () {
        var $this = $(this);
        var dialog = $this.find(".ui-dialog-content").data("ui-dialog");
        // if fluid option == true
        if (dialog.options.fluid) {
            var wWidth = $(window).width();
            // check window width against dialog width
            if (wWidth < dialog.options.maxWidth + 50) {
                // keep dialog from filling entire screen
                $this.css("max-width", "100%");
            } else {
                // fix maxWidth bug
                $this.css("max-width", dialog.options.maxWidth);
            }
            //reposition dialog
            dialog.option("position", dialog.options.position);
        }
    });
}
/***********************************************************
	END OF DIALOG MODAL
************************************************************/

/**********************************************************
	Global menu effects and events:
	- Top main navigation panel:
		Desktop:
			- Top navigation is fixed to browser top, menu section scrolls with page content;
			- Scroll effect: set to navigation to toolbar theme, show breakcrumb;
		Mobile:
			- Move user info to main menu panel;
			- top navgiation + user info are fixed to screen top;
			- menu section expand/collapse, takes full screen height, scrollable;
	- Top search panel:
		Desktop:
			- whole panel fixed to browser top;
		Mobile:
			- search form is fixed to screen top;
			- menu section takes full screen height, scrollable;
			- bottom section is fixed to screen bottom;
	- Sidebar menu:
		- max-width: 800px;
		- slide in/out;
		- hide toggle if mobile menu expaned, show when otherwise;
**********************************************************/

// Menu events after document loaded
$(document).ready(function() {
	// Top Menus
	initMenu();
	$(window).resize(function() {
		initMenu();
		setSidebarSlider();		// Sidebar menu slider;
	});

	/*****************************************************************
		Sign-in Modal
	 *****************************************************************/
	$("#menu-layer-signin").dialog({
		autoOpen: false,
		modal: true,
		width: "auto",
		maxWidth: 507,
		height: "auto",
		show: { duration: 1000 },
		hide: { duration: 1000 },
		resizable: false,
		position: { my: "center", at: "center", of: window } ,
		fluid: true
	});
	$("#btnSignin").on("click", function() {
    	$("#menu-layer-signin").dialog( "open" );
		return false;
    });

	/*****************************************************************
		Navigation - Main Menu Panel toggle
	 *****************************************************************/
	$("#menuBtn").click(function() {
		var $menuPanel = $("div#menu-panel-main");

		if ($menuPanel.hasClass("active")) {
			closeMainMenu();
		} else {
			$(this).addClass("active").attr("title", "Collapse");
			$menuPanel.addClass("active");
		}
		// Adjust content display:
		adjContent();
	});
	// Main Menu - mobile collapse/expand
	$("header#nav.mobile h3, header#nav.mobile .secondary h5:lt(2)").each(function() {
		$(this).click(function() {
			if ($(this).hasClass("expand")) {
				$(this).removeClass("expand");
			} else {
				$(this).addClass("expand");
			}
		});
	});

	/*****************************************************************
		Navigation - Search Panel toggle
	 *****************************************************************/
	$("div#searchBox").click(function() {
		var $searchPanel = $("div#menu-panel-search");

		// Close Main Menu panel:
		closeMainMenu();
		// Open Search Panel:
		$searchPanel.addClass("active");
		// Re-adjust search panel top margin - FORM height
 		$("header#nav.mobile div#menu-panel-search div#menu-search").css({ "margin-top": $("form#search").outerHeight() });
		// Adjust content display:
		adjContent();

		// Search Panel close button event:
		$("a.btnClose").click(function() {
			$searchPanel.removeClass("active");
			$("div#menu-panel-search div#menu-search").css({ "margin-top": 0 });
			// Adjust content display:
			adjContent();
		});
	});
	// Search menu: Popular Search terms, click to prefill FORM
	$("ul.keyword li").each(function() {
		$(this).click(function() {
			$("input#keyword").attr("value", $(this).text());
			//alert('/search/node/' + $(this).text());
			window.location('/search/node/' + $(this).text());
			//return false;
		});
	});

	/*****************************************************************
		Sidebar - MOBILE
		- menu, toggle;
	 *****************************************************************/
	setSidebarToggle();
	setSidebarSlider();

	/*****************************************************************
		Tab Nav - MOBILE
		- auto scroll to the active tab if scrollbar is on
	 *****************************************************************/
	if ($(window).size() < $("div.main-tabs-nav").outerWidth()) {
		// Commented out by CLB on 8/29/2017 to prevent rest of jquery from breaking...
		//$("div.main-tabs-nav").scrollLeft($("div.main-tabs-nav a.active").position().left - 30);
	}
});

/*****************************************************************
	Menu panels
	- Mobile: expand/collapse, partially scrollable;
	- Desktop: all fixed, page content scrollable;
 *****************************************************************/
function initMenu() {
	var $mainMenu = $("#menu-panel-main");
	var $userBox = $("div#userBox");

	if ($(window).width() <= 768) {
		// Mobile Menus:
		$("header#nav").removeClass("mobile").addClass("mobile");
		// Move User info into main menu panel:
		$userBox.prependTo($mainMenu);
	 	// Search menu scrollable - add extra top margin by search FORM height:
		$("header#nav.mobile div#menu-panel-search div#menu-search").css({ "margin-top": $("form#search").outerHeight() });

		// Remove Desktop scrolling effect
		$(window).unbind("scroll");
		$("div#navigation").removeClass("toolbar");
	} else {
		// Desktop Panels
		$("header#nav").removeClass("mobile");
		// Move User info back to top navigation:
		$userBox.insertBefore($("#searchBox"));
		// Search menu fixed - remove extra top margin from search FORM:
		$("div#menu-panel-search div#menu-search").css({ "margin-top": 0 });
		// Add scrolling effect - toolbar
		showToolbar();
	}
	// Adjust content display:
	adjContent();

	// Adjust main menu top margin by top navigation height;
	$mainMenu.css({ "margin-top": $("#navigation").outerHeight() });
}

/*****************************************************************
	Desktop scroll effect:
 *****************************************************************/
function showToolbar() {
	var $navigation = $("div#navigation");

	$(window).bind("scroll", function() {
		// Main Navigation
		if ($(this).scrollTop() > 200) {
			$navigation.addClass("toolbar");
		} else {
			$navigation.removeClass("toolbar");
		}
		// adjust main menu panel top according to navigation height
		$("#menu-panel-main").css({ "margin-top": $("#navigation").outerHeight() });
	});
}

/*****************************************************************
	Close Main Menu Panel
	- panel;
	- button;
 *****************************************************************/
function closeMainMenu() {
	$("div#menu-panel-main").removeClass("active");
	$("#menuBtn").removeClass("active").attr("title", "Expand");
}

/*****************************************************************
	Adjust content display status for scroll:
	- Desktop: scroll whole page content;
	- Mobile: scroll specific menu portion;
 *****************************************************************/
function adjContent() {
	if ($("header#nav").hasClass("mobile") && $("div[id^='menu-panel-'].active").length) {
		// Mobile - scroll open menu ONLY
		$("header#nav.mobile").siblings("header,div,footer").hide();
	} else {
		// Desktop - scroll whole page content;
		$("header#nav").siblings("header,div,footer").show();
	};

	// If Sidebar menu expanded
	if ($("a#sidebar-toggle").hasClass("close")) {
		if ($("div[id^='menu-panel-'].active").length) {
			// Hide sidebar toggle when top menu expanded
			$("a#sidebar-toggle").css("z-index", 0);
		} else {
			// Show sidebar toggle when top menu collapsed
			$("a#sidebar-toggle").css("z-index", 20);
		}
	};
}

/***********************************************************
	Sidebar menu:
	- slider:
		width <= 800px;
	- mobile views:
		- portrait - fixed if using full screen height;
		- landscape - scroll with content scroller;
************************************************************/
function setSidebarSlider() {
	var $menu = $("#sidebar-wrapper");
	var $toggle = $("#sidebar-toggle");

	if ($menu.length) {
		if ($(window).width() <= 800) {
			$menu.removeClass("slider").addClass("slider");

			if ($(window).height() >= $menu.height()) {
				$menu.css({
					position: "fixed",
					top: 0
				});
			} else {
				$menu.css({
					position: "absolute",
					//top: $menu.parents("div").offset().top
					top: $(document).scrollTop()
				});
			};
			$toggle.css({ top: $(window).height() - 70 + "px" }).show();
		} else {
			$menu.removeClass("slider").css("position", "relative").show();
			$toggle.hide();
		}
	}
}

function setSidebarToggle() {
	var $menu = $("#sidebar-wrapper");
	var $toggle = $("#sidebar-toggle");

	$toggle.click(function() {
		if ($(this).hasClass("close")) {
			$(this).removeClass("close");
			$menu.hide(300);
		} else {
			$(this).addClass("close");
			$menu.show(300);
		}
	});

	// Mobile - close menu if click jump links
	$("#sidebar ul.jump-links a").click(function() {
		// CURRENT menu state during the click event:
		if ($toggle.css("display") == "block") {
			$toggle.removeClass("close");
			$menu.hide(300);
		 }
	});
}
/***********************************************************
	END OF SIDEBAR MENU;
************************************************************/

$(document).ready(function() {
    $('#more-btn').click(function(event) {
			event.preventDefault();
        var get_last_post_display = $('.more_list:last').attr('id'); //get ip last <li>
        $('#more').prepend('<img src="/sites/all/themes/iii_responsive/images/ajax-load.gif">');
				$.ajax({
						url: '/clean-ajax-returns.php?data='+get_last_post_display,
						data: {
								txtsearch: $('#ajax').val()
						},
						type: "POST",
						dataType: "html",
						success: function (data) {
								$('#more img').remove();
								$('p#more').before(data);
						},
						error: function (xhr, status) {
								alert("Sorry, there was a problem!");
						},
						complete: function (xhr, status) {
								//$('#showresults').slideDown('slow')
						}
				});
    });

		$(document).on('click', "a[id^=more-btn-]", function(event) {
			var clicked_id = $(this).attr('id').replace(/more-btn-/, "");
			var clicked_num = $(this).attr('num');
			event.preventDefault();
				var get_last_post_display = $('.more_list-' + clicked_id + ':last').attr('id') + '::ajaxpagenum:'+clicked_num; //get id last <li>

				var last_post_arr = get_last_post_display.split('::');
				//ctid
				var ctid = last_post_arr[1].split(':');
				//console.log(ctid[1]);
				//template
				var template = last_post_arr[4].split(':');
				//console.log(template[1]);

				$('#more-' + clicked_id).prepend('<img src="/sites/all/themes/iii_responsive/images/ajax-load.gif">');
				$.ajax({
						url: '/clean-ajax-returns.php?data='+get_last_post_display,
						data: {
								txtsearch: $('#ajax').val()
						},
						type: "POST",
						dataType: "html",
						success: function (data) {
								$('#more-' + clicked_id + ' img').remove();
								$('p#more-' + clicked_id).before(data);
								var nomore =  $($.parseHTML(data)).filter("#more-hide-" + clicked_id);
								//console.log("#more-hide-" + clicked_id + " : " + nomore);
								if(nomore.length > 0){
									//console.log('Hide p more clicked id');
									$('p#more-' + clicked_id).hide();
								}
								var nomore_alt =  $($.parseHTML(data)).filter("#more-hide-" + template[1]);
								//console.log("#more-hide-" + template[1] + " : " + nomore_alt);
								if(nomore_alt.length > 0){
									//console.log('Hide p more clicked id');
									$('p#more-' + ctid[1]).hide();
								}
						},
						error: function (xhr, status) {
								alert("Sorry, there was a problem!");
						},
						complete: function (xhr, status) {
								//$('#showresults').slideDown('slow')
						}
				});
				$("#more-btn-" + clicked_id).attr('num', (parseFloat(clicked_num) + parseFloat(1)));
		});

		// Bookmark capture
    $("a[id^=book-mark-]").click(function(event) {
			var clicked_id = $(this).attr('id').replace(/book-mark-/, "");
			//alert(clicked_id);
			event.preventDefault();
			$.ajax({
				url: '/clean-ajax-returns.php?data_bookmark='+clicked_id,
				data: {
						txtsearch: $('#success').val()
				},
				type: "POST",
				dataType: "html",
				success: function (data) {
					// update bookmarked flag class
					//alert('#' + clicked_id);
					if($('#book-mark-' + clicked_id).hasClass('bookmarked')){
						$('#book-mark-' + clicked_id).removeClass("bookmarked");
					} else {
						$('#book-mark-' + clicked_id).addClass("bookmarked");
						//$('.node-type-article #book-mark-' + clicked_id).text("Favorited");
					}
				},
				error: function (xhr, status) {
					alert("Sorry, there was a problem!");
				},
				complete: function (xhr, status) {
					//$('#showresults').slideDown('slow')
				}
			});
    });

});

/***********************************************************
	SEARCH OVERRIDE;
	1. Scrape original search form elements we want.
	2. Hide original search form.
	3. Update search page based on new selections.
************************************************************/

$(document).ready(function() {

	$('.links-hot-topics').each(function(){
		$(this).detach().appendTo('#block-views-topics-areas-block');
	});

	$('.links-top-categories').each(function(){
		$(this).detach().appendTo('#block-views-topics-areas-block-1');
	});

	$("div.view-topics-areas div.view-content").each(function() {
		var topics = $(this);
		$(".topic-icon", this).click(function () {
			var trigger = $(this).attr("topic-icon-trigger");

			$('.views-row').each(function(){
				$(this).removeClass('topic-tab-row-inactive');
			});

			var topicType = '';
			if($(this).hasClass('hot-topics-tab')){
				//alert('hot topics');
				topicType = 'hot-topics-tab-row';
			} else if($(this).hasClass('top-categories-tab')){
				//alert('top categories');
				topicType = 'top-categories-tab-row';
			}

			topics.removeClass("active").addClass("active");

			$("div.views-row").removeClass("topic-active");
			$(this).parents("div.views-row").addClass("topic-active");
			$("." + topicType).each(function () {
				if($(this).hasClass('topic-active')){
					// do nothing
				} else {
					$(this).addClass('topic-tab-row-inactive');
				}
			});

			$(".topic-icon-links").each(function () {
				$(this).css("display", "none");
				if ($(this).attr("topic-icon-links-box") == trigger) {
					$(this).css("display", "block");
				}
			});
		});
		$(".topic-icon-close-links").click(function () {
			$(".topic-icon-links").each(function () {
				topics.removeClass("active");
				$(".topic-active").removeClass("topic-active");
				$(this).css("display", "none");
			});
			$('.views-row').each(function(){
				$(this).removeClass('topic-tab-row-inactive');
			});
		});
	})


  	$(".form-submit").addClass("btn");
	$("#amplifyform .webform-component-textfield").addClass("two-column");
	$("#amplifyform .webform-component-textfield").addClass("float-left-padding");
        $("#amplifyform .webform-component-email").addClass("two-column");
        $("#amplifyform .webform-component-email").addClass("float-left-padding");


	$("#amplifyform .webform-component-textarea").addClass("amp-left-padding");



	// Scrape original Drupal search form content type filter options
	$('#search-form .form-checkboxes .option').each(function () {
		var params = {};location.search.replace(/[?&]+([^=&]+)=([^&]*)/gi,function(s,k,v){params[k]=v})
		//alert(JSON.stringify(params));
		var selected = JSON.stringify(params);
		var key = $(this).attr('for');
		key = key.replace(/edit-template-/g,'');
		key = key.replace(/-/g,'_');
		var label = $(this).html();
		if(selected.indexOf(key) == -1){
			$('#sort_by').append($('<option>', {
					value: key,
					text: label
			}));
		} else {
			$('#sort_by').append($('<option>', {
					value: key,
					text: label,
					selected: true
			}));
		}
	});
	// Scrape original Drupal search form date options
	$('#search-form #edit-range option').each(function () {
		var params = {};location.search.replace(/[?&]+([^=&]+)=([^&]*)/gi,function(s,k,v){params[k]=v})
		//alert(JSON.stringify(params));
		var selected = JSON.stringify(params);
		var key = $(this).attr('value');
		var label = $(this).html();
		if(key!=''){
			if(selected.indexOf(key) == -1){
				$('#date_range').append($('<option>', {
						value: key,
						text: label
				}));
			} else {
				$('#date_range').append($('<option>', {
						value: key,
						text: label,
						selected: true
				}));
			}
		}
	});
	// Hide original Drupal search form
	$('#search-form').hide();
	// Update search results based on user's new selections
	$("#date_range,#sort_by").change(function() {
		var pathname = window.location.pathname;
		var date_option = $("#date_range").find('option:selected');
		var type_option = $("#sort_by").find('option:selected');
		if(type_option.val()=='' && date_option.val()==''){
			// reset the search term without filters
			window.location.href=pathname;
		}
		if(type_option.val()!=''){
			// append type selection
			pathname = pathname + '?template['+type_option.val()+']='+type_option.val();
		}
		if(date_option.val()!=''){
			// append date selection
			if (pathname.indexOf('?template') == -1) {
				pathname = pathname + '?range='+date_option.val();
			} else {
				pathname = pathname + '&range='+date_option.val();
			}
		}
		//alert(pathname);
		window.location.href=pathname;
	});

	// Hide login menu box
	$("#menu-layer-signin").dialog({
		autoOpen: false
	});

	// Events date picker
	$(document).ready(function() {
		$("input.date").datepicker();
		initEvents();
	});

	// Share paragraph
// 	$(document).ready(function() {
// 		$("div.article-b-share-icon").on('click', function () {
// 				var id_num = $(this).attr('id').replace('addthis_trigger-', '');
// 				$('div#addthis_trigger-' + id_num).slideToggle();
//         $('div#addthis_bar-' + id_num).slideToggle();
//     });
// 		$("div.article-b-share-icon-media").on('click', function () {
// 				var id_num = $(this).attr('id').replace('addthis_bar-', '');
//         $('div#addthis_bar-' + id_num).slideToggle();
// 				$('div#addthis_trigger-' + id_num).slideToggle();
//     });
// 	});

	$(document).ready(function() {

		$('.embed .element-hidden').each(function() {
				$(this).replaceWith("");
		});

		$('.embed p').each(function() {
			//alert($(this).html());
				if($(this).html().replace(/\s|&nbsp;/g, '').length == 0){
						//$(this).remove();
						$(this).replaceWith("");
				}
				if($(this).html().replace(/\s|/g, '').length == 0){
						//$(this).remove();
						$(this).replaceWith("");
				}
				if($(this).html().replace(/\s| /g, '').length == 0){
						//$(this).remove();
						$(this).replaceWith("");
				}
		});

		$('.field-name-body p, .field-name-body h2').each(function() {
			//alert($(this).html());
				if($(this).html().replace(/\s|&nbsp;/g, '').length == 0){
						//$(this).remove();
						$(this).replaceWith("<br/>");
				}
				if($(this).html().replace(/\s|/g, '').length == 0){
						//$(this).remove();
						$(this).replaceWith("<br/>");
				}
				if($(this).html().replace(/\s| /g, '').length == 0){
						//$(this).remove();
						$(this).replaceWith("<br/>");
				}
		});

		if (/(\/publications\/)/.test(window.location.pathname)) {
				// USED FOR INSURANCE TOPICS LEFT NAV ACTIVE STATE ON PAGE TEMPLATE CONTENT TYPES
				var $childli = $("div#block-nylon-publications-publication-articles-menu .active").parents('li:eq(1)');
				var $childlitwo = $("div#block-nylon-publications-publication-articles-menu .active").parents('li:eq(2)');
				$($childlitwo.get().reverse()).each(function(){
					if ($("#"+$(this).attr('id')).find('ul').length==0) {
					} else {
						$("#"+$(this).attr('id')).removeClass("collapsed").addClass("expanded");
					}
					$("#"+$(this).attr('id')+" ul.menu:first").show();
				});
				$($childli.get().reverse()).each(function(){
					if ($("#"+$(this).attr('id')).find('ul').length==0) {
					} else {
						$("#"+$(this).attr('id')).removeClass("collapsed").addClass("expanded");
						/*if($(this).attr('id')=='dhtml_menu-00200004'){
							$("div.node-table-chart").css({"border-top": "1px solid #C7C7C7","padding-top": "12px"});
							$(".node-table-chart h2").css({"font-size": "14px"});
							$(".node-table-chart p").css({"font-size": "11px", "margin": "0px 0px 0px 0px", "padding": "10px 0px 0px 0px"});
							$(".node-table-chart p a").css({"font-weight": "bold"});
							$(".node-table-chart .field-name-body p").css({"font-size": "14px", "font-style": "italic", "padding": "6px 0px 6px 0px"});
						}*/
					}
					$("#"+$(this).attr('id')+" ul.menu:first").show();
				});
		}

		// move main titles for printing download by chapter
		if($(".pdf-headers").length){
			$("div.pdf-headers").insertBefore($("h1#page-title"));
		}

			// format download by chapter form
			if($('#nylon-publication-pdf-criteria').length){

				// add classes for cild tree appearance
				$('#nylon-publication-pdf-criteria .form-type-checkbox label').each(function(){
					var chapstring = $(this).text();
					if(chapstring.substring(0,2)=== '--'){
						$(this).parent().addClass('subsubchapterop');
						$(this).text(chapstring.replace(/--/,''));
					} else if(chapstring.substring(0,1)=== '-'){
						$(this).parent().addClass('subchapterop');
						$(this).text(chapstring.replace(/-/,''));
					} else {
						$(this).parent().addClass('parentchapterop');
					}
				});

				// add check children functionality
				if($('.form-checkboxes').length > 0 && $('#nylon-publication-pdf-criteria').length > 0){
					$('.form-checkbox').click(function() {

						var clickedelement = $(this).attr("id").split("-");

						if(typeof clickedelement[4] != 'undefined'){
							var subsubchap = clickedelement[4];
							//alert(subsubchap);
						}
						if(typeof clickedelement[3] != 'undefined'){
							var subchap = clickedelement[3];
							//alert(subchap);
						}
						if(typeof clickedelement[2] != 'undefined'){
							var parentchap = clickedelement[2];
							//alert(parentchap);
						}

						if(typeof clickedelement[4] != 'undefined'){
							if($(this).is(':checked')){
							} else {
								$("#edit-chapters-" + parentchap).removeAttr('checked');
								$("#edit-chapters-" + parentchap + "-" + subchap).removeAttr('checked');
							}
						} else if(typeof clickedelement[3] != 'undefined'){
							if($(this).is(':checked')){
								$("input[id^='edit-chapters-" + parentchap + "-" + subchap + "-']").each( function() {
									$(this).attr("checked","checked");
								});
							} else {
								$("input[id^='edit-chapters-" + parentchap + "-" + subchap + "-']").each( function() {
									$(this).removeAttr('checked');
								});
								$("#edit-chapters-" + parentchap).removeAttr('checked');
							}
						} else if(typeof clickedelement[2] != 'undefined'){
							if($(this).is(':checked')){
								$("input[id^='edit-chapters-" + parentchap + "-']").each( function() {
									$(this).attr("checked","checked");
								});
							} else {
								$("input[id^='edit-chapters-" + parentchap + "-']").each( function() {
									$(this).removeAttr('checked');
								});
							}
						}
					});
				}

			}

			if($('.page-insurance-basics #articles').length > 0){
				$("body").on('DOMSubtreeModified', "#articles", function() {
					//alert('changed');
					if($('p#more-hide').length > 0){
						$('p#more-hide').hide();
						$('p#more').hide();
					}
				});
			}

			// Events calendar filter
			if($('#popup-date-filters').length > 0){

				// Start off fields blank
				$("input[name*='date_to']" ).val("");
				$("input[name*='date_from']" ).val("");
				$('#event-by-month').val("");

				// If change to month dropdown
				$('#event-by-month').on('change', function() {
					//alert(this.value);
					if(this.value!=''){
						$("input[name*='date_to']" ).val("");
						$("input[name*='date_from']" ).val("");
						// pull results by month
						var get_res_by_month = this.value;
						$('dl.event').remove();
						$('div.event-content-wrapper').html('<img src="/sites/all/themes/iii_responsive/images/ajax-load.gif">');
						$.ajax({
								url: '/clean-ajax-returns.php?event_data='+get_res_by_month,
								data: {
										txtsearch: $('#ajax').val()
								},
								type: "POST",
								dataType: "html",
								success: function (data) {
									$('div.event-content-wrapper img').remove();
									$('div.event-content-wrapper').html(data);
									//$('#more img').remove();
									//$('p#more').before(data);
								},
								error: function (xhr, status) {
										alert("Sorry, there was a problem!");
								},
								complete: function (xhr, status) {
										//$('#showresults').slideDown('slow')
								}
						});
					}
				});

				// If change to to/from calendar selections
				$("input[name*='date_to'], input[name*='date_from']").on('change', function() {
					//alert(this.value);
					if($("input[name*='date_to']").val()!='' && $("input[name*='date_from']").val()!=''){
						$('#event-by-month').val("");
						// pull results by month
						var get_res_by_month = $("input[name*='date_from']").val() + '::' + $("input[name*='date_to']").val();
						//alert(get_res_by_month);
						$('dl.event').remove();
						$('div.event-content-wrapper').html('<img src="/sites/all/themes/iii_responsive/images/ajax-load.gif">');
						$.ajax({
								url: '/clean-ajax-returns.php?event_data='+get_res_by_month,
								data: {
										txtsearch: $('#ajax').val()
								},
								type: "POST",
								dataType: "html",
								success: function (data) {
									$('div.event-content-wrapper img').remove();
									$('div.event-content-wrapper').html(data);
									//$('#more img').remove();
									//$('p#more').before(data);
								},
								error: function (xhr, status) {
										alert("Sorry, there was a problem!");
								},
								complete: function (xhr, status) {
										//$('#showresults').slideDown('slow')
								}
						});
					}
				});

			}

			$(".element-hidden").closest('p').addClass('hidden-p-element');
			//$("div.node-table-chart div.field-name-body").each(function(){
				$('.node-graph .field-name-body p:last-child, .node-table-chart .field-name-body p:last-child').addClass('last-p-table');
			//});

			$('#edit-submitted-question .form-type-checkbox').wrap('<div class="grid-962 three-column-962"><span class="btnBox"></span></div>');

			$('#nylon-publication-pdf-criteria').find('.form-type-checkbox').addClass('btnBox');
			$('#nylon-publication-pdf-criteria').find('.form-checkbox').removeClass('btnBox');

			if($('div.field-name-body h2.lg-head-added').length > 0){
				$('h2.lg-head-added').detach().insertBefore("div.field-name-body:first");
			}

			if($('div.pdf-headers').length > 0){
				$('div.pdf-headers').detach().insertBefore("div.wrapper:first");
			}

			if($('table#pdfHeader').length > 0){
				$('table#pdfHeader').detach().insertBefore("div.wrapper:first");
			}

	});

});


}(jQuery));
