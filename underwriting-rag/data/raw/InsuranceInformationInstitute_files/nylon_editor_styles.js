/*
	Custom style listing 
*/
jQuery(document).ready(function($) {
/*
	CKEDITOR.stylesSet.add('default',[{name:'Blue',element:'h3',styles:{color:'Blue'}},{name:'Red Title',element:'h3',styles:{color:'Red'}},{name:'Marker: Yellow',element:'span',styles:{'background-color':'Yellow'}},{name:'Marker: Green',element:'span',styles:{'background-color':'Lime'}},{name:'Big',element:'big'},{name:'Small',element:'small'},{name:'Typewriter',element:'tt'},{name:'Computer Code',element:'code'},{name:'Keyboard Phrase',element:'kbd'},{name:'Sample Text',element:'samp'},{name:'Variable',element:'var'},{name:'Deleted Text',element:'del'},{name:'Inserted Text',element:'ins'},{name:'Cited Work',element:'cite'},{name:'Inline Quotation',element:'q'},{name:'Language: RTL',element:'span',attributes:{dir:'rtl'}},{name:'Language: LTR',element:'span',attributes:{dir:'ltr'}},{name:'Image on Left',element:'img',attributes:{style:'padding: 5px; margin-right: 5px',border:'2',align:'left'}},{name:'Image on Right',element:'img',attributes:{style:'padding: 5px; margin-left: 5px',border:'2',align:'right'}},{name:'Borderless Table',element:'table',styles:{'border-style':'hidden','background-color':'#E6E6FA'}},{name:'Square Bulleted List',element:'ul',styles:{'list-style-type':'square'}}]);
	    // Block-level styles
	    { name : 'Blue Title', element : 'h2', styles : { 'color' : 'Blue' } },
	    { name : 'Red Title' , element : 'h3', styles : { 'color' : 'Red' } },
	 
	    // Inline styles
	    { name : 'CSS Style', element : 'span', attributes : { 'class' : 'my_style' } },
	    { name : 'Marker: Yellow', element : 'span', styles : { 'background-color' : 'Yellow' } },
		
*/
	if(window.CKEDITOR&&window.CKEDITOR.dom) {
		CKEDITOR.stylesSet.add( 'default',
		[ 
			{ name: "Table Is Sortable", element: "table", attributes: { "class": "tablesorter" } },
			{ name: "Non-sortable Table Header", element: "td", attributes: { "class": "tablehead" } },
			{ name: "Blockquote Left", 
			  element: "span", 
			  attributes: { 
			    "class": "blockquote-left" 
			  },
			  styles: {
				'font-family': 'proxima-nova',
				'font-style': 'italic',
				'width': '40%',
				'float': 'right',
				'padding': '20px',
				'border-left': 'solid 2px #42B09D',
				'border-bottom': 'solid 2px #42B09D',
				'margin': '15px',
				'text-align': 'left'  
			  }
			},
			{ name: "Blockquote Center", 
			  element: "span", 
			  attributes: { 
			    "class": "blockquote-center" 
			  },
			  styles: {
				'font-family': 'proxima-nova',
				'font-style': 'italic',
				'width': '40%',
				'float': 'right',
				'padding': '20px',
				'border-left': 'solid 2px #42B09D',
				'border-bottom': 'solid 2px #42B09D',
				'margin': '15px',
				'text-align': 'center'  
			  }
			},
			{ name: "Orange Arrow Bullets", element: "ul", attributes: { "class": "orange-arrows" } },
			{ name: "Responsive Image", element: "span", attributes: { "class": "responsive-image" } },
			{ name: "Custom Bold", element: "strong" },
			{ name: "Custom Italic", element: "em"},
			{ name: "Title H1", element: "h1" },
			{ name: "Title H2", element: "h2" },
			{ name: "Title H3", element: "h3" },
			{ name: "Title H4", element: "h4" }, 
			{ name: "Custom Ruler", element: "hr" },
			{ name: "Right Bullets", element: "div", attributes: { "class": "rightBullets" } },
			{ name: "Table Title", element: "div", attributes: { "class": "tableTitle" } },
			{ name: "Footnote", element: "span", attributes: { "class": "superScript" } } 
		]);
	}
}); 