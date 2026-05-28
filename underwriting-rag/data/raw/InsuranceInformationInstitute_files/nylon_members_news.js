//jQuery(document).ready(function($) {
(function ($) {
	// Store our function as a property of Drupal.behaviors.
	Drupal.behaviors.nylon_members_news = {
		attach: function (context, settings) { 
			
			// Added by CLB 01/27/2017 to correct issue of too many Lexus Nexis API calls
			var pathArray = window.location.pathname.split( '/' );
			//alert(pathArray[3]);
			if(
			(typeof pathArray[1] !== 'undefined' && pathArray[1]=='my-iii') || 
			(typeof pathArray[1] !== 'undefined' && pathArray[1]=='members' && typeof pathArray[2] !== 'undefined' && pathArray[2]=='news') || 
			(typeof pathArray[1] !== 'undefined' && pathArray[1]=='my-iii' && typeof pathArray[2] !== 'undefined' && pathArray[2]=='news' && typeof pathArray[3] !== 'undefined' && pathArray[3]=='member-bulletins')
			){
				//console.log('var1: ' + pathArray[1]);
				//console.log('var1: ' + pathArray[2]);
			
				showNewsContent(); 
				if ($("div#daily")) {
					//showDailyContent();
				};
					
				function showDailyContent() {
					var $newsCol = [  
						// Members Bulletin
						[ "16938", "Industry News" ],
						[ "24854", "Regional News" ],
						[ "16319", "International News" ] 
					]; 
					for (var k=0; k<$newsCol.length; k++) {
						loadDailyNews($newsCol[k][0]);
					}; 
				}
				
				function showNewsContent() {
					var $newsCol = [ 
						// Issues in the News:
						[ "26914", "Accounting/Solvency" ],
						[ "26647", "Auto Insurance/Highway Safety" ],
						[ "16318", "Catastrophes" ],
						[ "21737", "Climate Change" ],
						[ "26650", "Cyber Risk" ], 
						//[ "16697", "Company/Industry News" ],
						//[ "25954", "Credit" ],
						//[ "26650", "Disaster News Releases" ],
						//[ "15487", "Finance (includes Mortgage Industry and Banking)" ],
						[ "25956", "Financial Results/Company Operations" ],
						[ "16268", "Fraud (includes Crime and Investigations)" ],
						[ "26648", "Homeowners" ],
						[ "16697", "IMPACT: The Insurance Industry's Contribution to Community Development" ],
						[ "16319", "International News" ],
						[ "26649", "Liability/Medical Malpractice" ],
						[ "6678",  "Life/Health (includes Annuities and Retirement)" ],
						[ "27069", "Regulatory Issues" ],
						[ "26828", "Terrorism" ],
						[ "25955", "Workers Comp/Safety" ],  
						
						
						// Members Bulletin
						[ "16938", "Industry News" ],
						[ "24854", "Regional News" ] 
					];
					for (var k=0; k<$newsCol.length; k++) {  
						loadNewsIssues($newsCol[k][0]); 
					} 
				}
								
				function loadNewsIssues($arg) { 
					var $baseURL = "https://www6.lexisnexis.com/publisher/EndUser?";
					var $obj = $("div#newsContent h2#news_" + $arg);
					var $obj_dl = $("div#newsContent dl#news_" + $arg + "_dl");
					var $newsURL = $baseURL + "Action=TopicGetLnpJSArray&orgId=614&topicId=" + $arg + "&topicsOnly=false&showBriefs=false";
					 
					//news-jump-links
					$('div.news-jump-links').replaceWith('<hr><h5>JUMP TO:</h5><ul class="jump-links">' + $('ul.news-jump').html() + '</ul>');
					
					//$.ajaxSetup({ cache: true });
					$.getScript($newsURL, function() {
						
						var pathArr = window.location.pathname.split( '/' );
						if(typeof pathArr[1] !== 'undefined' && pathArr[1]=='my-iii' && typeof pathArr[3] == 'undefined'){
							news.length = '1';
						}
						 
						for (var i=0; i<news.length; i++) {
							//alert(JSON.stringify(news[i], null, 4));
							if (news[i].doc_id) {
								
								urls = $baseURL + "Action=UserDisplayFullDocument&orgId=" + news[i].gid + "&docId=" + news[i].doc_id + "&topicId=" + news[i].topicid + "&start=1&topics=single";
								
								if(news.length=='1' && typeof pathArr[3] == 'undefined'){  
								
									var orig_date = news[i].pub_date.split("/");
									var months = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
									var display_month = months[orig_date[0] - 1];
								
									$obj.replaceWith('<a href="' + urls.replace( 'http:', 'https:' ) + '" target="_blank" class="title">' + news[i].title + '</a>'
												+ '<div class="subtitle">' + news[i].publication + '; Page N/A<br>' + display_month + ' ' + orig_date[1] + ', ' + orig_date[2] + '</div>');
												
									//$obj.remove();
									$("#kill_me_on_load_a").remove();
									
								} else {
									/*$obj.append("<dt><a href='" + urls + "' target='_blank'>" + news[i].title + "</a></dt>"
												+ "<dd class=\"accent\"><div class=\"accented\">" + news[i].publication + " ... " + news[i].pub_date + "</div></dd>");*/
												
									$obj_dl.append('<a href="' + urls.replace( 'http:', 'https:' ) + '" target="_blank" class="header">' + news[i].title + '</a>'
												+ '<div class="subtitle">' + news[i].publication + ' ... ' + news[i].pub_date + '</div><hr>');

								}
							}
						};
						//$.ajaxSetup({ cache: false });
						
						if(news.length <= 2){
								// hmmm, do something
						}
					});	
				}
				
				// I.I.I. Daily - one bullet from each topic;
				function loadDailyNews($arg) {
					var $baseURL = "https://www6.lexisnexis.com/publisher/EndUser?";
					var $obj = $("div#dailyContent ul#daily");
					var $newsURL = $baseURL + "Action=TopicGetLnpJSArray&orgId=614&topicId=" + $arg + "&topicsOnly=false&showBriefs=false";
						
					$.getScript($newsURL, function() {    
						var $count = 0;
						var i = 0; 
						while ($count == 0 && i < news.length) {
							if (news[i].doc_id) {
								urls = $baseURL + "Action=UserDisplayFullDocument&orgId=" + news[i].gid + "&docId=" + news[i].doc_id + "&topicId=" + news[i].topicid + "&start=1&topics=single";
								$obj.append("<li><a href='" + urls + "' target='_blank'>" + news[i].title + "</a></li>");
								$count = 1;
							};  
							i += 1;
						};  
					});		
				} 
			}
		}
	}
}(jQuery));