(function ($) {
  Drupal.behaviors.customSharingCount = {
    attach: function (context, settings) {
      $('.sharethis-buttons .sharethis-wrapper span').click(function () {
        var node_id = settings.custom_social_sharing.node_id;
        var social_media_class = $(this).attr('class');
        var icon;
        if (social_media_class.includes('st_facebook')) {
          icon = 'facebook';
        }
        else if (social_media_class.includes('st_twitter')) {
          icon = 'twitter';
        }
        else if (social_media_class.includes('st_linkedin')) {
          icon = 'linkedin';
        }
        $.ajax({
          type: 'POST',
          cache: false,
          url: '/api/custom-sharing-count',
          data: JSON.stringify({ node_id: node_id, class: icon }),
          dataType: 'json',
        });
      });
    }
  };
})(jQuery);
