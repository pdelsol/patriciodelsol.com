/*  Table of Contents 
01. MENU ACTIVATION
02. GALLERY JAVASCRIPT
03. FITVIDES RESPONSIVE VIDEOS
04. Backstretch
05. SCROLLTOFIXED
06. Show/Hide Sidebar
07. easyPieChart
08. Skills Bar Animations
09. Isotope
*/


jQuery(document).ready(function($) {


/*
=============================================== 01. MENU ACTIVATION  ===============================================
*/

	jQuery("ul.sf-menu").supersubs({ 
	        minWidth:    3,   // minimum width of sub-menus in em units 
	        maxWidth:    20,   // maximum width of sub-menus in em units 
			extraWidth:  1     // extra width can ensure lines don't sometimes turn over 
	                           // due to slight rounding differences and font-family 
	    }).superfish({ 
			animation:  {opacity:'show'},
			animationOut:  {opacity:'hide'},
			speed:         200,           // speed of the opening animation. Equivalent to second parameter of jQuery’s .animate() method
			speedOut:      'normal',
			autoArrows:    true,               // if true, arrow mark-up generated automatically = cleaner source code at expense of initialisation performance 
			dropShadows:   false,               // completely disable drop shadows by setting this to false 
			delay:     400               // 1.2 second delay on mouseout 
		});



/*
=============================================== 02. GALLERY JAVASCRIPT  ===============================================
*/

	$('.gallery-progression').flexslider({
		animation: "fade",      
		slideDirection: "horizontal", 
		slideshow: false,         
		slideshowSpeed: 7000,  
		animationDuration: 200,        
		directionNav: true,             
		useCSS: false,
		controlNav: true               
	});

	$('.synopsis-slider-pro').flexslider({
		animation: "fade",      
		slideDirection: "horizontal", 
		slideshow: false,         
		slideshowSpeed: 7000,  
		animationDuration: 200,        
		directionNav: false,             
		controlNav: true               
	});


/*
=============================================== 03. FITVIDES RESPONSIVE VIDEOS  ===============================================
*/

	$("body").imagesLoaded( function(){ 
		$("body").fitVids();
	});


/*
=============================================== 08. Backstretch ===============================================
*/	

$('body.resume').imagesLoaded( function(){
});
		
/*
=============================================== 09. SCROLLTOFIXED  ===============================================
*/

	 $('#sidebar-padding').scrollToFixed({
		 spacerClass:"pro-spacer",
	         marginTop: function() {
	             var marginTop = $(window).height() - $('#sidebar-padding').outerHeight(true) - 0;
	             if (marginTop >= 0) return 0;
	             return marginTop;
	         }
	 });
	
	
/*
=============================================== 10. Show/Hide Sidebar  ===============================================
*/
	 
 	$(".show-hide-pro").click(function(){
		$("body").toggleClass("toggle-active-pro"); 
 	});
	
 	$(".tablet-show-hide").click(function(){
		$("#sidebar-padding nav").toggleClass("toggle-nav-pro"); 
		$("#navigation-sidebar-pro").toggleClass("toggle-nav-pro"); 
		$(".tablet-show-hide").toggleClass("toggle-nav-button-pro"); 
 	});	
	
/*
=============================================== 11. easyPieChart  ===============================================
*/	

	
$.each(['chart'], function(i, classname) {
  var $elements = $('.' + classname)

  $elements.each(function() {
    new Waypoint({
      element: this,
      handler: function(direction) {

         	$(function() {
        $('.chart').easyPieChart({
            barColor: '#8f8f8f',
			trackColor: '#d4d4d4',
			lineWidth: 5,
			size: 155,
			scaleLength: 0,
			onStep: function (from, to, percent) {
                $(this.el).find('.percent').text(Math.round(percent));
            }
        });
    });
      },
      offset: 'bottom-in-view',
      group: classname
    })
  })
})	
	

/*
=============================================== 12. Skills Bar Animations  ===============================================
*/	
	
$.each(['skill-synopsis'], function(i, classname) {
  var $elements = $('.' + classname)

  $elements.each(function() {
    new Waypoint({
      element: this,
      handler: function(direction) {

          $(this.element).addClass('active-pro')
      },
      offset: 'bottom-in-view',
      group: classname
    })
  })
})
	
	
/*
=============================================== 13. Isotope  ===============================================
*/
	
	var $winsize = $(window).width();
	var $guttersize = $winsize * 0.015;
	
	var $isocontainer = $('.isotope');
	$('.isotope').imagesLoaded( function(){
		// init Isotope
		$('.isotope').isotope({ filter: '.init' });
		var $container = $('.isotope').isotope({
			itemSelector: '.isotope-item',
			layoutMode: 'masonry',
			masonry: { "gutter": $guttersize },
			transitionDuration: '0.8s'
		});
	  // filter functions
	  var filterFns = {
	  };
	  // bind filter button click
	  $('#filters').on( 'click', 'button', function() {
		var filterValue = $( this ).attr('data-filter');
		// use filterFn if matches value
		filterValue = filterFns[ filterValue ] || filterValue;
		$container.isotope({ filter: filterValue });
	  });
	  // change is-checked class on buttons
	  $('.button-group').each( function( i, buttonGroup ) {
		var $buttonGroup = $( buttonGroup );
		$buttonGroup.on( 'click', 'button', function() {
		  $buttonGroup.find('.is-checked').removeClass('is-checked');
		  $( this ).addClass('is-checked');
		});
	  });

	//Timeout
	setTimeout(function() {
	$isocontainer.isotope('layout');
	}, 120); 
	  
	});	 

	
	//Isotope Reorder Layout on Window Resize
	var tilefix;
	$(window).on('resize', function() {
		tilefix = $('.isotope-item').width();
		$isocontainer.isotope('layout');
	});


	
	
/****** Positioning Adjustments *********/
$(function() {
    $('.event-container').find('.event-time-border').css('height', 96+$('.event-container').height());
});
	
	
	
	
// END
});
