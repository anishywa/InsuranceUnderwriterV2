(function ($) {
	// Store our function as a property of Drupal.behaviors.
	Drupal.behaviors.nylon_form_overrides = {
		attach: function (context, settings) {
			
			// Overwrite beforeSubmit on add button
			if($('#file-entity-add-upload').length > 0){
				
				// hide upload button because it's confusing
				$('.form-item input.form-submit[value=Upload]', context).hide();
				
				// force confirm when image is same as current and will be replaced.
				$("#file-entity-add-upload input#edit-submit").click(function($event) {
						var currimg = $("label.media-filename",parent.document);
						//alert(currimg.text() + " / " + $('#edit-upload-upload').val().toLowerCase());
						//console.log($('#file-entity-add-upload').serializeArray());
						if(currimg.text()==''){
							$('.form-item input.form-file', context).change(function() {
								$parent = $(this).closest('.form-item');
				
								//setTimeout to allow for validation
								//would prefer an event, but there isn't one
								setTimeout(function() {
									if(!$('.error', $parent).length) {
										$('input.form-submit[value=Upload]', $parent).mousedown();
									}
								}, 1);
							});
						
							$(".ajax").unbind("submit");
							
						} else {
							if(currimg.text()==$('#edit-upload-upload').val().toLowerCase()){
								var r = confirm("WARNING! - You are about to replace a file with another of the same name.");
							} else if(currimg.text()!=$('#edit-upload-upload').val().toLowerCase()){
								var r = confirm("WARNING! - You are about to change this file reference. Content that may be linking to this file will need to be changed.");
							}
							if (r) {
							
								$('.form-item input.form-file', context).change(function() {
									$parent = $(this).closest('.form-item');
					
									//setTimeout to allow for validation
									//would prefer an event, but there isn't one
									setTimeout(function() {
										if(!$('.error', $parent).length) {
											$('input.form-submit[value=Upload]', $parent).mousedown();
										}
									}, 1);
								});
							
								$(".ajax").unbind("submit");
							} else {
								$event.preventDefault();
							}
						}
				});
			}
			
			// Overwrite beforeSubmit on edit button
			/*if($('#file-entity-edit').length > 0){
			}*/
			
			// Hide edit button because it's confusing
			if($('.ctools-modal-media-file-edit').length > 0){
				$('.ctools-modal-media-file-edit').hide();
			}
			$('#edit-field-graph-und-0').change(function(){
				$('.ctools-modal-media-file-edit').hide();
			});
			
			// bind to show/hide events so we know when to stop media 
			// module from trying to reshow the edit media button
			$.each(['show', 'hide'], function (i, ev) {
				var el = $.fn[ev];
				$.fn[ev] = function () {
					this.trigger(ev);
					return el.apply(this, arguments);
				};
			});
			
			if( typeof(CKEDITOR) !== "undefined" ){
				//Default ckeditor link target to _blank
				CKEDITOR.on( 'dialogDefinition', function( ev ) {
						// Take the dialog name and its definition from the event data.
						var dialogName = ev.data.name;
						var dialogDefinition = ev.data.definition;
				
						// Check if the definition is from the dialog window you are interested in (the "Link" dialog window).
						if ( dialogName == 'link' ) {
								// Get a reference to the "Link Info" tab.
								var targetTab = dialogDefinition.getContents( 'target' );
				
								// Set the default value for the URL field.
								var targetField = targetTab.get( 'linkTargetType' );
								targetField[ 'default' ] = '_blank';
						}
				});
			}
			
			if($('div.media-thumbnail').length > 0 && $('div.label-override').length > 0){
				$('div.label-override').each(function(){
					if($(this).text().indexOf('Size: ')!= -1){
						$(this).insertAfter($(this).prev('div').find('.media-thumbnail'));
					} else {
						$(this).insertAfter($(this).next('div').find('.media-thumbnail'));
					}
				});
			}
			
		}
	}
}(jQuery));